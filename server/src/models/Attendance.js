const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
    student_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: [true, 'Student is required']
    },
    class_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class',
        required: [true, 'Class is required']
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    },
    class_subject_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ClassSubject',
        required: false
    },
    date: {
        type: Date,
        required: [true, 'Date is required'],
        default: Date.now
    },
    status: {
        type: String,
        enum: ['present', 'absent', 'late', 'excused'],
        required: [true, 'Status is required'],
        default: 'present'
    },
    recorded_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Recorder is required']
    },
    linked_fee_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Fee'
    },
    notes: {
        type: String,
        trim: true
    }
}, {
    timestamps: true
});

// Indexes for performance
attendanceSchema.index({ student_id: 1, date: -1 });
attendanceSchema.index({ class_id: 1, date: -1 });
attendanceSchema.index({ class_subject_id: 1, date: -1 });
attendanceSchema.index({ date: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
