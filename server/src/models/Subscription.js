const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true
    },
    plan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubscriptionPlan',
        required: true
    },
    plan_name: {
        type: String,
        required: true
    },
    price: {
        type: Number,
        required: true
    },
    start_date: {
        type: Date,
        required: true,
        default: Date.now
    },
    end_date: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ['active', 'expired', 'suspended', 'cancelled', 'renewed'],
        default: 'active'
    },
    auto_renew: {
        type: Boolean,
        default: false
    },
    renewed_from: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subscription',
        default: null
    },
    payment_method: {
        type: String,
        enum: ['credit_card', 'digital_wallet', 'cash', 'bank_transfer', 'free'],
        default: 'free'
    },
    paid_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    paid_at: {
        type: Date
    },
    notes: String
}, {
    timestamps: true
});

subscriptionSchema.index({ organization: 1, status: 1 });
subscriptionSchema.index({ end_date: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
