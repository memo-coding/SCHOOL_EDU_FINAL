const mongoose = require('mongoose');

const submissionFileSchema = new mongoose.Schema({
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
        type: Number
    },
    mime_type: {
        type: String
    }
}, { _id: true });

const homeworkSubmissionSchema = new mongoose.Schema({
    homework_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Homework',
        required: [true, 'Homework reference is required']
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    },
    student_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: [true, 'Student reference is required']
    },
    files: [submissionFileSchema],
    comment: {
        type: String,
        trim: true
    },
    quiz_answers: [{
        question_id: { type: mongoose.Schema.Types.ObjectId },
        selected_option: { type: Number }
    }],
    submitted_at: {
        type: Date,
        default: Date.now
    },
    grade: {
        type: Number,
        min: 0
    },
    feedback: {
        type: String,
        trim: true
    },
    graded_at: {
        type: Date
    },
    graded_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Teacher'
    },
    status: {
        type: String,
        enum: ['pending', 'graded', 'late', 'resubmitted'],
        default: 'pending'
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes
homeworkSubmissionSchema.index({ homework_id: 1 });
homeworkSubmissionSchema.index({ student_id: 1 });
homeworkSubmissionSchema.index({ status: 1 });
// Compound index to ensure one submission per student per homework
homeworkSubmissionSchema.index({ homework_id: 1, student_id: 1 }, { unique: true });

// Virtual to check if submission was late
homeworkSubmissionSchema.virtual('is_late').get(function () {
    // This will be populated when homework is joined
    return false; // Calculated in controller with homework.due_date
});

// Pre-save hook to detect late submissions
homeworkSubmissionSchema.pre('save', async function () {
    if (this.isNew) {
        const Homework = mongoose.model('Homework');
        const homework = await Homework.findById(this.homework_id);
        if (homework && this.submitted_at > homework.due_date) {
            this.status = 'late';
        }
    }
});

// Static method to delete old submission files (>3 months)
homeworkSubmissionSchema.statics.cleanOldFiles = async function () {
    const fs = require('fs').promises;
    const path = require('path');

    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const oldSubmissions = await this.find({
        submitted_at: { $lt: threeMonthsAgo },
        'files.0': { $exists: true }
    });

    for (const submission of oldSubmissions) {
        for (const file of submission.files) {
            try {
                const fullPath = path.join(__dirname, '../../public', file.file_path);
                await fs.unlink(fullPath);
            } catch (err) {
                console.error(`[Cleanup] Failed to delete file: ${file.file_path}`, err.message);
            }
        }
        // Clear files array but keep submission record
        submission.files = [];
        await submission.save();
    }

    return oldSubmissions.length;
};

module.exports = mongoose.model('HomeworkSubmission', homeworkSubmissionSchema);
