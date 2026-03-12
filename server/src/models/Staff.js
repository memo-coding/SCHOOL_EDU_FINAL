const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User reference is required'],
        unique: true
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    },
    staff_code: {
        type: String,
        required: [true, 'Staff code is required'],
        unique: true,
        trim: true,
        uppercase: true
    },
    job_title: {
        type: String,
        required: [true, 'Job title is required'],
        trim: true
    },
    department: {
        type: String,
        required: [true, 'Department is required'],
        trim: true
    },
    basic_salary: {
        type: Number,
        required: [true, 'Basic salary is required'],
        min: 0
    },
    allowances: {
        type: Number,
        default: 0,
        min: 0
    },
    employment_date: {
        type: Date,
        default: Date.now
    },
    bank_info: {
        bank_name: String,
        account_number: String,
        branch: String
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'on_leave', 'resigned', 'terminated'],
        default: 'active'
    },
    contract_type: {
        type: String,
        enum: ['full_time', 'part_time', 'contractual'],
        default: 'full_time'
    }
}, {
    timestamps: true
});

staffSchema.index({ status: 1 });
staffSchema.index({ department: 1 });
// staff_code is already indexed via unique: true in the schema definition

staffSchema.statics.generateStaffCode = async function () {
    const year = new Date().getFullYear().toString().slice(-2);
    const count = await this.countDocuments() + 1;
    return `STF${year}${count.toString().padStart(4, '0')}`;
};

module.exports = mongoose.model('Staff', staffSchema);
