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
    subdomain: {
        type: String,
        unique: true,
        sparse: true,
        lowercase: true,
        trim: true,
        index: true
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
        enum: ['pending', 'active', 'suspended', 'blocked', 'cancelled'],
        default: 'pending'
    },
    subscription_status: {
        type: String,
        enum: ['active', 'expired', 'suspended', 'none'],
        default: 'none'
    },
    blocked_at: Date,
    blocked_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    deleted_at: Date,
    governorate: {
        type: String,
        trim: true
    },
    city: {
        type: String,
        trim: true
    },
    latitude: {
        type: Number,
        min: -90,
        max: 90
    },
    longitude: {
        type: Number,
        min: -180,
        max: 180
    },
    settings: {
        logo_url: String,
        primary_color: { type: String, default: '#3b82f6' },
        contact_email: String,
        contact_phone: String,
        address: String,
        paymob: {
            api_key: { type: String, default: '' },
            hmac_secret: { type: String, default: '' },
            iframe_id: { type: String, default: '' },
            card_integration_id: { type: String, default: '' },
            vodafone_integration_id: { type: String, default: '' },
            fawry_integration_id: { type: String, default: '' }
        }
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Organization', organizationSchema);
