const jwt = require('jsonwebtoken');
const { User, Permission } = require('../models');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');
const rateLimit = require('express-rate-limit');

// In-memory user cache to avoid DB lookup on every request
const userCache = new Map();
const USER_CACHE_TTL = 60 * 1000; // 60 seconds

const getCachedUser = async (userId) => {
  const cached = userCache.get(userId);
  if (cached && Date.now() - cached.timestamp < USER_CACHE_TTL) {
    return cached.data;
  }
  const user = await User.findById(userId);
  if (user) {
    userCache.set(userId, { data: user, timestamp: Date.now() });
  }
  return user;
};

// Exported for cache invalidation on user updates
const invalidateUserCache = (userId) => {
  userCache.delete(userId.toString());
};

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route',
      errors: ['No token provided']
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await getCachedUser(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
        errors: ['Invalid token']
      });
    }

    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'User account is deactivated',
        errors: ['Account inactive']
      });
    }

    req.user = user;

    // Check if subdomain matches user's organization
    // req.org_id might be set by identifyOrganization middleware
    if (req.org_id && user.role !== ROLES.SYSTEM_OWNER && user.org_id) {
      if (user.org_id.toString() !== req.org_id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You are not authorized to access this organization',
          errors: ['Organization mismatch']
        });
      }
    }

    // Attach org_id from user if not already set by subdomain (for local/direct access)
    if (!req.org_id) {
      req.org_id = user.org_id;
    }

    next();
  } catch (error) {
    logger.error(`[Auth] Token verification failed: ${error.message}`);
    return res.status(401).json({
      success: false,
      message: 'Not authorized to access this route',
      errors: ['Invalid token']
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to perform this action',
        errors: [`Role ${req.user.role} is not authorized`]
      });
    }
    next();
  };
};

// Simple permission cache with 5min TTL
const permissionCache = new Map();
const PERMISSION_CACHE_TTL = 5 * 60 * 1000;

const checkPermission = (resource, action) => {
  return async (req, res, next) => {
    try {
      const cacheKey = `${req.user.role}:${resource}:${action}`;
      const cached = permissionCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < PERMISSION_CACHE_TTL) {
        if (!cached.granted) {
          return res.status(403).json({
            success: false,
            message: `Not authorized to ${action} ${resource}`,
            errors: [`Permission denied for ${action} on ${resource}`]
          });
        }
        return next();
      }

      const permission = await Permission.findOne({ role: req.user.role });

      if (!permission) {
        return res.status(403).json({
          success: false,
          message: 'No permissions defined for this role',
          errors: ['Permission configuration missing']
        });
      }

      const granted = !!(permission.permissions[resource] && permission.permissions[resource][action]);
      permissionCache.set(cacheKey, { granted, timestamp: Date.now() });

      if (!granted) {
        return res.status(403).json({
          success: false,
          message: `Not authorized to ${action} ${resource}`,
          errors: [`Permission denied for ${action} on ${resource}`]
        });
      }

      next();
    } catch (error) {
      return next(error);
    }
  }
};

const isOwnerOrAdmin = (getResourceUserId) => {
  return async (req, res, next) => {
    try {
      if (['super_admin', 'admin'].includes(req.user.role)) {
        return next();
      }

      const resourceUserId = await getResourceUserId(req);

      if (resourceUserId && resourceUserId.toString() === req.user._id.toString()) {
        return next();
      }

      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this resource',
        errors: ['You can only access your own data']
      });
    } catch (error) {
      return next(error);
    }
  }
};

/**
 * requireSystemOwner — Defense-in-depth guard for Owner-only routes.
 * Always re-validates the role directly from the DB (bypasses cache) to prevent
 * stale-cache escalation attacks. Use this AFTER protect() on sensitive endpoints.
 */
const requireSystemOwner = async (req, res, next) => {
  try {
    // req.user is already set by protect(), but we re-fetch from DB to bypass cache
    const freshUser = await User.findById(req.user._id).select('role is_active').lean();

    if (!freshUser) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
        errors: ['Invalid session']
      });
    }

    if (!freshUser.is_active) {
      return res.status(403).json({
        success: false,
        message: 'Account deactivated',
        errors: ['Your account has been deactivated']
      });
    }

    if (freshUser.role !== ROLES.SYSTEM_OWNER) {
      logger.warn(`[Security] Unauthorized owner access attempt by user ${req.user._id} (role: ${freshUser.role}) on ${req.method} ${req.originalUrl}`);
      return res.status(403).json({
        success: false,
        message: 'Access restricted to system owner only',
        errors: ['Forbidden']
      });
    }

    next();
  } catch (error) {
    logger.error(`[requireSystemOwner] Error: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Authorization check failed'
    });
  }
};

/**
 * ownerRateLimiter — Strict rate limit for owner dashboard API endpoints.
 * Protects against brute-force and enumeration attacks.
 */
const ownerRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,                  // max 200 requests per 15 min per IP
  standardHeaders: true,
  legacyHeaders: false,
  validate: { default: false },
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  skip: (req) => {
    // Only apply to authenticated system owner requests
    return !req.user || req.user.role !== ROLES.SYSTEM_OWNER;
  }
});

module.exports = {
  protect,
  authorize,
  checkPermission,
  isOwnerOrAdmin,
  invalidateUserCache,
  requireSystemOwner,
  ownerRateLimiter
};
