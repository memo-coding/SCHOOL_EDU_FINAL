const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Department name is required'],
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
departmentSchema.index({ name: 1, org_id: 1 }, { unique: true });

module.exports = mongoose.model('Department', departmentSchema);
