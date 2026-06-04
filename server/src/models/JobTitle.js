const mongoose = require('mongoose');

const jobTitleSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Job title name is required'],
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    }
}, {
    timestamps: true
});

// Ensure name is unique within the same organization
jobTitleSchema.index({ name: 1, org_id: 1 }, { unique: true });

module.exports = mongoose.model('JobTitle', jobTitleSchema);
