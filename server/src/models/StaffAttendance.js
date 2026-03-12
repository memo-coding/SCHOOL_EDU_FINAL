const mongoose = require('mongoose');

const staffAttendanceSchema = new mongoose.Schema({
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
    date: {
        type: Date,
        required: [true, 'Date is required']
    },
    check_in: {
        type: String, // HH:mm format
    },
    check_out: {
        type: String, // HH:mm format
    },
    status: {
        type: String,
        enum: ['present', 'absent', 'late', 'early_leave', 'on_leave', 'holiday'],
        default: 'present'
    },
    notes: {
        type: String,
        trim: true
    }
}, {
    timestamps: true
});

// One attendance record per staff per day
staffAttendanceSchema.index({ staff_id: 1, date: 1 }, { unique: true });
staffAttendanceSchema.index({ date: 1 });
staffAttendanceSchema.index({ status: 1 });

module.exports = mongoose.model('StaffAttendance', staffAttendanceSchema);
