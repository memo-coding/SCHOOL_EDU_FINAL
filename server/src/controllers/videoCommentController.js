const { asyncHandler, AppError } = require('../middleware/errorHandler');
const VideoComment = require('../models/VideoComment');
const Course = require('../models/Course');
const { ROLES } = require('../config/constants');

// @desc    Get comments for a specific material
// @route   GET /api/courses/:courseId/materials/:materialId/comments
// @access  Private
const getComments = asyncHandler(async (req, res) => {
    const { materialId } = req.params;
    const isTeacher = [ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(req.user.role);

    const comments = await VideoComment.getCommentsForMaterial(materialId, {
        org_id: req.org_id,
        includeAll: isTeacher, // Teachers see pending/rejected comments
        limit: 100
    });

    res.status(200).json({
        success: true,
        data: comments
    });
});

// @desc    Create a new comment or reply
// @route   POST /api/courses/:courseId/materials/:materialId/comments
// @access  Private
const createComment = asyncHandler(async (req, res) => {
    const { courseId, materialId } = req.params;
    const { content, parent_id } = req.body;

    // Verify course exists
    const course = await Course.findOne({ _id: courseId, org_id: req.org_id });
    if (!course) throw new AppError('Course not found', 404);

    // Verify material exists in course
    const material = course.materials.id(materialId);
    if (!material) throw new AppError('Material not found in this course', 404);

    // Teachers auto-approve, students need moderation
    const isTeacher = [ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(req.user.role);
    const status = isTeacher ? 'approved' : 'pending';

    const comment = await VideoComment.create({
        material_id: materialId,
        course_id: courseId,
        org_id: req.org_id,
        user_id: req.user._id,
        content,
        parent_id: parent_id || null,
        status
    });

    const populatedComment = await VideoComment.findOne({ _id: comment._id, org_id: req.org_id })
        .populate('user_id', 'personal_info role');

    res.status(201).json({
        success: true,
        message: isTeacher ? 'Comment posted' : 'Comment submitted for moderation',
        data: populatedComment
    });
});

// @desc    Delete a comment
// @route   DELETE /api/comments/:id
// @access  Private
const deleteComment = asyncHandler(async (req, res) => {
    const comment = await VideoComment.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!comment) throw new AppError('Comment not found', 404);

    const isOwner = comment.user_id.toString() === req.user._id.toString();
    const isTeacher = [ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(req.user.role);

    if (!isOwner && !isTeacher) {
        throw new AppError('Not authorized to delete this comment', 403);
    }

    // Soft delete
    comment.is_deleted = true;
    await comment.save();

    res.status(200).json({
        success: true,
        message: 'Comment deleted'
    });
});

// @desc    Update a comment
// @route   PUT /api/comments/:id
// @access  Private
const updateComment = asyncHandler(async (req, res) => {
    const { content } = req.body;

    if (!content || !content.trim()) {
        throw new AppError('Comment content is required', 400);
    }

    const comment = await VideoComment.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!comment) throw new AppError('Comment not found', 404);

    const isOwner = comment.user_id.toString() === req.user._id.toString();

    if (!isOwner) {
        throw new AppError('Not authorized to edit this comment', 403);
    }

    // Update content
    comment.content = content.trim();

    // If the comment was rejected/approved it might need re-moderation,
    // but to keep it simple we can just set it back to pending if they are a student
    const isTeacher = [ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN].includes(req.user.role);
    if (!isTeacher) {
        comment.status = 'pending';
    }

    await comment.save();

    res.status(200).json({
        success: true,
        message: 'Comment updated',
        data: comment
    });
});

// @desc    Moderate a comment (Approve/Reject)
// @route   PUT /api/comments/:id/moderate
// @access  Teacher
const moderateComment = asyncHandler(async (req, res) => {
    const { status, rejection_reason } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
        throw new AppError('Invalid status', 400);
    }

    const comment = await VideoComment.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!comment) throw new AppError('Comment not found', 404);

    comment.status = status;
    comment.moderated_by = req.user._id;
    comment.moderated_at = new Date();
    if (status === 'rejected') {
        comment.rejection_reason = rejection_reason;
    }

    await comment.save();

    res.status(200).json({
        success: true,
        message: `Comment ${status}`,
        data: comment
    });
});

// @desc    Pin/Unpin a comment
// @route   PUT /api/comments/:id/pin
// @access  Teacher
const pinComment = asyncHandler(async (req, res) => {
    const comment = await VideoComment.findOne({ _id: req.params.id, org_id: req.org_id });
    if (!comment) throw new AppError('Comment not found', 404);

    // Only teachers can pin, and only top-level comments
    if (comment.parent_id) {
        throw new AppError('Only top-level comments can be pinned', 400);
    }

    comment.is_pinned = !comment.is_pinned;
    await comment.save();

    res.status(200).json({
        success: true,
        message: comment.is_pinned ? 'Comment pinned' : 'Comment unpinned',
        data: comment
    });
});

module.exports = {
    getComments,
    createComment,
    deleteComment,
    moderateComment,
    pinComment,
    updateComment
};
