const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    organization: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true
    },
    subscription: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subscription',
        required: true
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    payment_method: {
        type: String,
        enum: ['credit_card', 'digital_wallet', 'cash', 'bank_transfer', 'instapay'],
        required: true
    },
    status: {
        type: String,
        enum: ['completed', 'pending', 'failed', 'refunded'],
        default: 'completed'
    },
    receipt_image: String,
    paid_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    paid_at: {
        type: Date,
        default: Date.now
    },
    notes: String,
    reference_number: {
        type: String
    }
}, {
    timestamps: true
});

paymentSchema.index({ organization: 1, paid_at: -1 });
paymentSchema.index({ subscription: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
