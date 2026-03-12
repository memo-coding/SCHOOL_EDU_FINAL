const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Organization name is required'],
        trim: true
    },
    slug: {
        type: String,
        required: [true, 'Organization slug is required'],
        unique: true,
        lowercase: true,
        trim: true
    },
    type: {
        type: String,
        enum: ['center', 'organization', 'teacher', 'other'],
        default: 'center'
    },
    owner_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    subscription_plan: {
        type: String,
        enum: ['free', 'basic', 'premium', 'unlimited'],
        default: 'free'
    },
    status: {
        type: String,
        enum: ['active', 'suspended', 'cancelled'],
        default: 'active'
    },
    settings: {
        logo_url: String,
        primary_color: { type: String, default: '#3b82f6' },
        contact_email: String,
        contact_phone: String,
        address: String
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Organization', organizationSchema);
