const mongoose = require('mongoose');

const ActivityLogSchema = new mongoose.Schema({
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        index: true
    },
    action: {
        type: String, // CREATE, UPDATE, DELETE, LOGIN, LOGOUT, etc.
        required: true
    },
    target: {
        type: String, // Human readable name of the target (e.g., "John Doe" or "Class 1A")
    },
    model: {
        type: String, // User, Class, Student, etc.
        required: true
    },
    model_id: {
        type: mongoose.Schema.Types.ObjectId,
        // No ref here as it can be dynamic
    },
    details: {
        type: mongoose.Schema.Types.Mixed, // Object containing changed fields, metadata, etc.
    },
    ip: {
        type: String
    },
    user_agent: {
        type: String
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for faster queries
ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index({ org_id: 1, createdAt: -1 });
ActivityLogSchema.index({ actor: 1 });
ActivityLogSchema.index({ model: 1, model_id: 1 });

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
