const mongoose = require('mongoose');

const subscriptionPlanSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        enum: ['free', 'basic', 'premium', 'unlimited']
    },
    label: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true,
        default: 0
    },
    duration_days: {
        type: Number,
        default: 30
    },
    max_students: {
        type: Number,
        default: 50
    },
    max_classes: {
        type: Number,
        default: 3
    },
    max_products: {
        type: Number,
        default: 5
    },
    features: [{
        type: String
    }],
    is_active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);
