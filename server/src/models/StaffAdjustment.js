const mongoose = require('mongoose');

const staffAdjustmentSchema = new mongoose.Schema({
    staff_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Staff',
        required: [true, 'Staff reference is required']
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    },
    type: {
        type: String,
        enum: ['bonus', 'penalty'],
        required: [true, 'Adjustment type is required']
    },
    amount: {
        type: Number,
        required: [true, 'Amount is required'],
        min: 0
    },
    reason: {
        type: String,
        required: [true, 'Reason is required'],
        trim: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['pending', 'applied', 'cancelled'],
        default: 'applied' // By default applied unless explicitly pending
    },
    applied_to_payroll: {
        type: Boolean,
        default: false // Set to true when included in a monthly payroll
    }
}, {
    timestamps: true
});

staffAdjustmentSchema.index({ staff_id: 1 });
staffAdjustmentSchema.index({ type: 1 });
staffAdjustmentSchema.index({ date: 1 });
staffAdjustmentSchema.index({ applied_to_payroll: 1 });

module.exports = mongoose.model('StaffAdjustment', staffAdjustmentSchema);
