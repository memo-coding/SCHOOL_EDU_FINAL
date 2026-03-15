const mongoose = require('mongoose');

const videoCommentSchema = new mongoose.Schema({
    // Reference to the specific material (video) within a course
    material_id: {
        type: mongoose.Schema.Types.ObjectId,
        required: [true, 'Material ID is required'],
        index: true
    },
    org_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Organization',
        required: true,
        index: true
    },
    // Parent course for easier querying
    course_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: [true, 'Course ID is required'],
        index: true
    },
    // Comment author
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User ID is required']
    },
    // Comment content
    content: {
        type: String,
        required: [true, 'Comment content is required'],
        trim: true,
        maxlength: [1000, 'Comment cannot exceed 1000 characters']
    },
    // For nested replies - null means top-level comment
    parent_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'VideoComment',
        default: null
    },
    // Moderation status
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'approved'
    },
    // Teacher can pin important comments
    is_pinned: {
        type: Boolean,
        default: false
    },
    // Soft delete
    is_deleted: {
        type: Boolean,
        default: false
    },
    // Moderation metadata
    moderated_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    moderated_at: {
        type: Date
    },
    rejection_reason: {
        type: String,
        trim: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for efficient querying
videoCommentSchema.index({ material_id: 1, status: 1, is_deleted: 1 });
videoCommentSchema.index({ parent_id: 1 });
videoCommentSchema.index({ user_id: 1 });

// Virtual for replies count
videoCommentSchema.virtual('replies', {
    ref: 'VideoComment',
    localField: '_id',
    foreignField: 'parent_id',
    match: { is_deleted: false, status: 'approved' }
});

// Static method to get comments with nested replies
videoCommentSchema.statics.getCommentsForMaterial = async function (materialId, options = {}) {
    const { includeAll = false, limit = 50 } = options;

    // If includeAll is false (student view), only show approved top-level comments
    // If includeAll is true (teacher view), show all status
    const matchCondition = includeAll
        ? { material_id: new mongoose.Types.ObjectId(materialId), is_deleted: false, parent_id: null }
        : { material_id: new mongoose.Types.ObjectId(materialId), is_deleted: false, parent_id: null, status: 'approved' };

    return this.aggregate([
        { $match: matchCondition },
        { $sort: { is_pinned: -1, createdAt: -1 } },
        { $limit: limit },
        {
            $lookup: {
                from: 'users',
                localField: 'user_id',
                foreignField: '_id',
                as: 'author',
                pipeline: [
                    { $project: { 'personal_info.first_name': 1, 'personal_info.last_name': 1, role: 1, avatar: 1 } }
                ]
            }
        },
        { $unwind: '$author' },
        {
            $lookup: {
                from: 'videocomments',
                localField: '_id',
                foreignField: 'parent_id',
                as: 'replies',
                pipeline: [
                    { $match: includeAll ? { is_deleted: false } : { is_deleted: false, status: 'approved' } },
                    { $sort: { createdAt: 1 } },
                    { $limit: 10 },
                    {
                        $lookup: {
                            from: 'users',
                            localField: 'user_id',
                            foreignField: '_id',
                            as: 'author',
                            pipeline: [
                                { $project: { 'personal_info.first_name': 1, 'personal_info.last_name': 1, role: 1, avatar: 1 } }
                            ]
                        }
                    },
                    { $unwind: '$author' }
                ]
            }
        }
    ]);
};

// Static to count pending comments for a course (for teacher dashboard)
videoCommentSchema.statics.getPendingCount = async function (courseId) {
    return this.countDocuments({
        course_id: courseId,
        status: 'pending',
        is_deleted: false
    });
};

module.exports = mongoose.model('VideoComment', videoCommentSchema);
