const mongoose = require('mongoose');

const staffPayrollSchema = new mongoose.Schema({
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
    month: {
        type: Number,
        required: true,
        min: 1,
        max: 12
    },
    year: {
        type: Number,
        required: true,
        min: 2020
    },
    base_salary: {
        type: Number,
        required: true
    },
    total_bonuses: {
        type: Number,
        default: 0
    },
    total_penalties: {
        type: Number,
        default: 0
    },
    absent_deductions: {
        type: Number,
        default: 0
    },
    net_salary: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'paid', 'cancelled'],
        default: 'pending'
    },
    payment_date: Date,
    payment_method: {
        type: String,
        enum: ['cash', 'bank_transfer', 'check'],
        default: 'bank_transfer'
    },
    adjustments: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'StaffAdjustment'
    }],
    notes: String
}, {
    timestamps: true
});

// Ensure only one payroll record per staff per month/year
staffPayrollSchema.index({ staff_id: 1, month: 1, year: 1 }, { unique: true });
staffPayrollSchema.index({ status: 1 });
staffPayrollSchema.index({ month: 1, year: 1 });

module.exports = mongoose.model('StaffPayroll', staffPayrollSchema);
