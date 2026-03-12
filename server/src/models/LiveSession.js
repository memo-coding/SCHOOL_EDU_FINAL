const mongoose = require('mongoose');

const liveSessionSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Session title is required'],
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    teacher_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Teacher reference is required']
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    },
    class_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class',
        required: [true, 'Class assignment is required']
    },
    subject_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
        required: [true, 'Subject reference is required']
    },
    link: {
        type: String,
        required: [true, 'Session link (Zoom/Meetings/etc) is required'],
        trim: true
    },
    status: {
        type: String,
        enum: ['scheduled', 'live', 'ended'],
        default: 'scheduled'
    },
    scheduled_start: {
        type: Date,
        required: [true, 'Scheduled start time is required']
    },
    teacher_notes: {
        type: String,
        trim: true,
        select: false // Only returned when explicitly requested (for the teacher)
    },
    actual_start: Date,
    actual_end: Date
}, {
    timestamps: true
});

// Index for quick filtering by class and status
liveSessionSchema.index({ class_id: 1, status: 1 });
liveSessionSchema.index({ teacher_id: 1 });

module.exports = mongoose.model('LiveSession', liveSessionSchema);
