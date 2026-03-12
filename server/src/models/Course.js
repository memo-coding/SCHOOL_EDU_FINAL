const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    type: {
        type: String,
        enum: ['video', 'file', 'link'],
        required: true
    },
    url: {
        type: String,
        required: true
    },
    file_path: {
        type: String // Local path if uploaded
    },
    description: {
        type: String,
        trim: true
    },
    uploaded_at: {
        type: Date,
        default: Date.now
    },
    thumbnail: {
        type: String // Path to video thumbnail/cover
    }
}, { _id: true });

const courseSchema = new mongoose.Schema({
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
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    teacher_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Teacher',
        required: false
    },
    materials: [materialSchema],
    is_free: {
        type: Boolean,
        default: true
    },
    price: {
        type: Number,
        default: 0,
        min: 0
    },
    paid_students: [{
        student_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Student'
        },
        paid_at: {
            type: Date,
            default: Date.now
        },
        payment_method: {
            type: String,
            enum: ['cash', 'bank_transfer', 'mobile_wallet', 'online'],
            default: 'cash'
        }
    }],
    is_active: {
        type: Boolean,
        default: true
    },
    thumbnail: {
        type: String // Path to course cover image
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Index for quick lookup by class/subject
courseSchema.index({ class_subject_id: 1 });
courseSchema.index({ teacher_id: 1 });

module.exports = mongoose.model('Course', courseSchema);
