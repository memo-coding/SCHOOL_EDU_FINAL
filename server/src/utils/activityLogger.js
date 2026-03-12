const ActivityLog = require('../models/ActivityLog');

/**
 * Logs a system activity.
 * @param {Object} req - Express request object (to extract user, ip, etc.)
 * @param {String} action - Action performed (e.g., 'CREATE', 'UPDATE')
 * @param {String|Object} target - Description of target OR target object.
 * @param {Object} details - Additional details (e.g., changes, metadata)
 * @param {Object} extraDetails - Extra details to merge into details
 */
const logActivity = async (req, action, target, details = {}, extraDetails = {}) => {
    try {
        if (!req.user) {
            console.warn('Attempted to log activity without authenticated user.');
            return;
        }

        // Merge details and extraDetails if provided
        // Also convert Mongoose documents to plain objects to avoid saving internal state
        let finalDetails = {};
        if (details && typeof details.toObject === 'function') {
            finalDetails = details.toObject();
        } else if (details && typeof details === 'object') {
            finalDetails = { ...details };
        }

        if (extraDetails && typeof extraDetails === 'object') {
            finalDetails = { ...finalDetails, ...extraDetails };
        }

        // SANITIZATION: Remove any Mongoose-internal or function properties
        // This prevents the "leaked function" issue (e.g. $model)
        Object.keys(finalDetails).forEach(key => {
            if (key.startsWith('$') || typeof finalDetails[key] === 'function') {
                delete finalDetails[key];
            }
        });

        let model = 'System';

        // Priority for model detection:
        // 1. Explicitly provided in finalDetails
        // 2. Extracted from target string if it's a known model name
        // 3. Fallback to 'System'

        if (finalDetails.model && typeof finalDetails.model === 'string') {
            model = finalDetails.model;
        } else {
            const knownModels = ['User', 'Class', 'Student', 'Teacher', 'Subject', 'Fee', 'Shift'];
            if (typeof target === 'string' && knownModels.includes(target)) {
                model = target;
            }
        }

        let model_id = finalDetails.model_id || null;
        let targetDescription = 'Unknown';

        if (typeof target === 'string') {
            targetDescription = target;
        } else if (target && typeof target === 'object') {
            // Attempt to extract information from object
            model_id = target._id || model_id;

            if (model === 'User' || target.personal_info) {
                targetDescription = `${target.personal_info?.first_name || ''} ${target.personal_info?.last_name || ''}`.trim() || target.username || 'Unknown User';
            } else if (model === 'Class') {
                targetDescription = target.class_name || `Grade ${target.grade}-${target.section}`;
            } else if (model === 'Student') {
                targetDescription = target.student_code || 'Unknown Student';
            } else if (target.name) {
                targetDescription = target.name;
            } else if (target.title) {
                targetDescription = target.title;
            } else {
                targetDescription = target._id?.toString() || 'Unknown';
            }
        }

        await ActivityLog.create({
            actor: req.user._id,
            org_id: req.org_id,
            action,
            target: targetDescription,
            model,
            model_id,
            details: finalDetails,
            ip: req.ip || req.connection.remoteAddress,
            user_agent: req.headers['user-agent']
        });

    } catch (error) {
        console.error('Failed to create activity log:', error);
    }
};

module.exports = logActivity;
