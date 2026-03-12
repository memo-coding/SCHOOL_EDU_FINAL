const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
    filename: {
        type: String,
        required: true
    },
    original_name: {
        type: String,
        required: true
    },
    file_path: {
        type: String,
        required: true
    },
    file_size: {
        type: Number // in bytes
    },
    mime_type: {
        type: String
    }
}, { _id: true });

const quizQuestionSchema = new mongoose.Schema({
    text: {
        type: String,
        required: true
    },
    options: [{
        type: String,
        required: true
    }],
    correctOption: {
        type: Number, // Index of the correct option
        required: true
    },
    points: {
        type: Number,
        default: 1
    }
}, { _id: true });

const homeworkSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Homework title is required'],
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    class_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class',
        required: [true, 'Class is required']
    },
    class_subject_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ClassSubject',
        required: true
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    },
    subject_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
        required: [true, 'Subject is required']
    },
    teacher_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Teacher',
        required: [true, 'Teacher is required']
    },
    due_date: {
        type: Date,
        required: [true, 'Due date is required']
    },
    max_points: {
        type: Number,
        default: 100,
        min: [1, 'Max points must be at least 1']
    },
    attachments: [attachmentSchema],
    type: {
        type: String,
        enum: ['assignment', 'quiz'],
        default: 'assignment'
    },
    quiz_questions: [quizQuestionSchema],
    status: {
        type: String,
        enum: ['active', 'archived'],
        default: 'active'
    },
    allow_late_submission: {
        type: Boolean,
        default: false
    },
    late_penalty_percent: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for efficient queries
homeworkSchema.index({ class_id: 1 });
homeworkSchema.index({ subject_id: 1 });
homeworkSchema.index({ teacher_id: 1 });
homeworkSchema.index({ due_date: 1 });
homeworkSchema.index({ status: 1 });
homeworkSchema.index({ createdAt: -1 });

// Virtual to get submissions count
homeworkSchema.virtual('submissions', {
    ref: 'HomeworkSubmission',
    localField: '_id',
    foreignField: 'homework_id'
});

// Virtual to check if homework is past due
homeworkSchema.virtual('is_past_due').get(function () {
    return new Date() > this.due_date;
});

// Static method to archive old homework (>3 months)
homeworkSchema.statics.archiveOld = async function () {
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    return this.updateMany(
        { due_date: { $lt: threeMonthsAgo }, status: 'active' },
        { $set: { status: 'archived' } }
    );
};

module.exports = mongoose.model('Homework', homeworkSchema);
