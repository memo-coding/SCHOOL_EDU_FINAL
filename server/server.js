require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const connectDB = require('./src/config/database');
const routes = require('./src/routes');
const morgan = require('morgan');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('./src/middleware/mongoSanitize');
const hpp = require('hpp');
const compression = require('compression');
const logger = require('./src/utils/logger');
const { errorHandler } = require('./src/middleware/errorHandler');
const { identifyOrganization } = require('./src/middleware/orgSubdomain');
const { initializeData, seedDemoData } = require('./src/utils/initData');
const { initScheduledTasks } = require('./src/utils/scheduledTasks');
const { getSystemHealth } = require('./src/utils/health');
const { sendSecurityAlert } = require('./src/utils/securityAlert');
const { protect, authorize } = require('./src/middleware/auth');
const { ROLES } = require('./src/config/constants');

const app = express();
const server = http.createServer(app);
const { initializeSocket } = require('./src/socket');

let isSocketInitialized = false;

const allowedOrigins = process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : ['*'];

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps or curl requests)
    if (!origin || allowedOrigins.includes('*')) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

const path = require('path');

app.use(helmet()); // Secure HTTP headers
app.use(compression()); // Gzip compression

// Rate Limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Increased to 100 to support shared school IPs
  message: {
    success: false,
    message: 'Too many login attempts, please try again after 15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { default: false },
  handler: (req, res, next, options) => {
    try {
      sendSecurityAlert('Auth Brute-Force Attempt', { ip: req.ip, target: req.originalUrl });
    } catch (_) { /* ignore if security alert fails */ }
    res.status(options.statusCode).send(options.message);
  }
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Generous: 1000 requests per windowMs
  keyGenerator: (req) => {
    return req.ip;
  },
  message: {
    success: false,
    message: 'Too many requests, please try again after 15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { default: false },
  handler: (req, res, next, options) => {
    try {
      sendSecurityAlert('High Traffic/DDoS Attempt', { ip: req.ip, target: req.originalUrl });
    } catch (_) { /* ignore if security alert fails */ }
    res.status(options.statusCode).send(options.message);
  }
});

// Apply rate limiters
app.use('/api/auth', authLimiter);
app.use('/api', (req, res, next) => {
  // Skip generous limiter for auth routes as they have their own strict limiter
  if (req.path.startsWith('/auth')) return next();
  apiLimiter(req, res, next);
});

// Identify Organization from Subdomain
app.use(identifyOrganization);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Data Sanitization
app.use(mongoSanitize); // Prevent NoSQL injection
app.use(hpp()); // Prevent HTTP Parameter Pollution

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));
}

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'School Management System API',
    data: {
      version: '1.0.0',
      documentation: '/api/health',
      endpoints: {
        auth: '/api/auth',
        users: '/api/users',
        students: '/api/students',
        teachers: '/api/teachers',
        classes: '/api/classes',
        subjects: '/api/subjects',
        class_subjects: '/api/class-subjects',
        fees: '/api/fees',
        absences: '/api/absences',
        notifications: '/api/notifications',
        schedules: '/api/schedules',
        system_health: '/api/system/health'
      }
    }
  });
});

app.get('/api/system/health', protect, authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), (req, res) => {
  res.json({
    success: true,
    data: getSystemHealth()
  });
});

app.use('/api', routes);

app.use((req, res) => {
  logger.warn(`Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: 'Route not found',
    errors: [`Cannot ${req.method} ${req.originalUrl}`]
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    await connectDB();

    // Initialize Socket.io AFTER DB connection is ready
    if (!isSocketInitialized) {
      initializeSocket(server);
      isSocketInitialized = true;
    }

    await initializeData();

    if (process.env.SEED_DEMO_DATA === 'true') {
      await seedDemoData();
    }

    // Initialize scheduled maintenance tasks
    initScheduledTasks();

    server.listen(PORT, '0.0.0.0', () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION!', { name: err?.name, message: err?.message, stack: err?.stack });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION!', { name: err?.name, message: err?.message, stack: err?.stack });
});

startServer();
