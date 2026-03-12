const { Organization, Student, Class, Product } = require('../models');
const { SUBSCRIPTION_PLANS } = require('../config/constants');
const { asyncHandler, AppError } = require('./errorHandler');

/**
 * Middleware to check if an organization has reached its subscription limits
 * @param {string} resource - The resource to check (students, classes, products)
 */
exports.checkSubscriptionLimit = (resource) => {
    return asyncHandler(async (req, res, next) => {
        // Skip for system owners
        if (req.user.role === 'system_owner') {
            return next();
        }

        const org = await Organization.findById(req.org_id);
        if (!org) {
            throw new AppError('Organization not found', 404);
        }

        const plan = SUBSCRIPTION_PLANS[org.subscription_plan.toUpperCase()];
        if (!plan) {
            throw new AppError('Invalid subscription plan', 400);
        }

        let currentCount = 0;
        let maxLimit = 0;

        switch (resource) {
            case 'students':
                currentCount = await Student.countDocuments({ org_id: req.org_id });
                maxLimit = plan.maxStudents;
                break;
            case 'classes':
                currentCount = await Class.countDocuments({ org_id: req.org_id });
                maxLimit = plan.maxClasses;
                break;
            case 'products':
                currentCount = await Product.countDocuments({ org_id: req.org_id });
                maxLimit = plan.maxProducts;
                break;
            default:
                return next();
        }

        if (currentCount >= maxLimit) {
            throw new AppError(`Subscription limit reached: Your current plan (${org.subscription_plan}) allows a maximum of ${maxLimit} ${resource}. Please upgrade your plan.`, 403);
        }

        next();
    });
};
