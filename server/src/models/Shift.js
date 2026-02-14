const mongoose = require('mongoose');

const ShiftSchema = new mongoose.Schema({
    employee_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    start_time: {
        type: Date,
        required: true
    },
    end_time: {
        type: Date
    },
    initial_cash: {
        type: Number,
        default: 0
    },
    cash_collected: {
        type: Number,
        default: 0
    },
    expenses: [{
        description: { type: String, required: true },
        amount: { type: Number, required: true },
        category: { type: String, default: 'Other' },
        time: { type: Date, default: Date.now },
        approved_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    }],
    expected_cash: {
        type: Number
    },
    actual_cash: {
        type: Number
    },
    difference: {
        type: Number, // positive = overage, negative = shortage
    },
    status: {
        type: String,
        enum: ['OPEN', 'CLOSED'],
        default: 'OPEN'
    },
    notes: {
        type: String
    },
    is_flagged: {
        type: Boolean,
        default: false
    },
    flag_reason: {
        type: String
    }
}, {
    timestamps: true
});

// Index to find open shifts quickly
ShiftSchema.index({ employee_id: 1, status: 1 });

module.exports = mongoose.model('Shift', ShiftSchema);
