const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
    student_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: true
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    },
    exam_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Exam',
        required: false
    },
    exam_result_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ExamResult',
        required: false
    },
    title: {
        type: String,
        required: function () { return !this.exam_id; }
    },
    status: {
        type: String,
        enum: ['PENDING', 'ISSUED'],
        default: 'PENDING'
    },
    certificate_number: {
        type: String,
        unique: true,
        sparse: true
    },
    issued_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    issued_at: {
        type: Date
    },
    expiry_date: {
        type: Date
    },
    metadata: {
        grade_achieved: String,
        score_percentage: Number,
        department: String,
        job_title: String,
        template: {
            type: String,
            enum: ['classic', 'modern', 'luxury'],
            default: 'classic'
        }
    }
}, {
    timestamps: true
});

// Generate certificate number before save if issued
certificateSchema.pre('save', async function () {
    if (this.status === 'ISSUED' && !this.certificate_number) {
        this.certificate_number = `CERT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }
});

module.exports = mongoose.model('Certificate', certificateSchema);
