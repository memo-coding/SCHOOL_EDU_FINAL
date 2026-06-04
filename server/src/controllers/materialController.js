const { asyncHandler, AppError } = require('../middleware/errorHandler');
const Material = require('../models/Material');
const logger = require('../utils/logger');

// @desc    Upload general material
// @route   POST /api/materials
// @access  Teacher/Admin
const uploadMaterial = asyncHandler(async (req, res) => {
    const { title, type, url, description, grade, class_id, subject_id, allow_download } = req.body;

    // Files handled by upload.fields
    const files = req.files || {};
    let filePath = files.file ? `/uploads/materials/${files.file[0].filename}` : null;
    let thumbnailPath = files.thumbnail ? `/uploads/materials/${files.thumbnail[0].filename}` : null;
    let finalUrl = url;

    if (type !== 'link' && filePath) {
        finalUrl = filePath;
    }

    if (!finalUrl && type !== 'link') {
        throw new AppError('File or URL is required', 400);
    }

    const material = await Material.create({
        title,
        org_id: req.org_id,
        type,
        url: finalUrl,
        file_path: filePath,
        description,
        grade: Number(grade),
        class_id: class_id && class_id !== 'none' ? class_id : null,
        subject_id: subject_id && subject_id !== 'none' ? subject_id : null,
        uploaded_by: req.user._id,
        allow_download: allow_download === 'true' || allow_download === true,
        thumbnail: thumbnailPath
    });

    res.status(201).json({
        success: true,
        data: material
    });
});

// @desc    Get all general materials
// @route   GET /api/materials
// @access  Private
const getMaterials = asyncHandler(async (req, res) => {
    let filter = { org_id: req.org_id };

    // For students, only show materials matching their grade/class
    if (req.user.role === 'student') {
        const student = await require('../models/Student').findOne({ user_id: req.user._id, org_id: req.org_id }).populate('class_id');
        if (!student || !student.class_id) {
            // Return empty array if student profile or class not found
            logger.debug('Student profile or class not found for user:', req.user._id);
            return res.status(200).json({ success: true, data: [] });
        }

        filter = {
            $or: [
                { class_id: student.class_id._id },
                { grade: student.class_id.grade }
            ]
        };
    }

    const materials = await Material.find(filter)
        .sort('-createdAt')
        .populate('uploaded_by', 'personal_info email role')
        .populate('class_id', 'class_name grade')
        .populate('subject_id', 'subject_name subject_code');

    res.status(200).json({
        success: true,
        data: materials
    });
});

// @desc    Delete material
// @route   DELETE /api/materials/:id
// @access  Owner/Admin
const deleteMaterial = asyncHandler(async (req, res) => {
    const material = await Material.findOne({ _id: req.params.id, org_id: req.org_id });

    if (!material) {
        throw new AppError('Material not found', 404);
    }

    // Authorization
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin' && material.uploaded_by.toString() !== req.user._id.toString()) {
        throw new AppError('Unauthorized', 403);
    }

    await material.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Material deleted successfully'
    });
});

// @desc    Update material
// @route   PUT /api/materials/:id
// @access  Owner/Admin
const updateMaterial = asyncHandler(async (req, res) => {
    const material = await Material.findOne({ _id: req.params.id, org_id: req.org_id });

    if (!material) {
        throw new AppError('Material not found', 404);
    }

    // Authorization: only uploader or admin/super_admin
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin' && material.uploaded_by.toString() !== req.user._id.toString()) {
        throw new AppError('Not authorized to edit this material', 403);
    }

    const { title, description, type, url, allow_download } = req.body;

    // Update text fields if provided
    if (title) material.title = title;
    if (description !== undefined) material.description = description;
    if (type) material.type = type;
    if (allow_download !== undefined) {
        material.allow_download = allow_download === 'true' || allow_download === true;
    }

    // Handle file replacement
    const files = req.files || {};
    if (files.file && files.file[0]) {
        const newFilePath = `/uploads/materials/${files.file[0].filename}`;
        material.file_path = newFilePath;
        material.url = newFilePath;
    } else if (url) {
        // Only update url from body if no new file was uploaded
        material.url = url;
        if (type === 'link') {
            material.file_path = null;
        }
    }

    // Handle thumbnail replacement
    if (files.thumbnail && files.thumbnail[0]) {
        material.thumbnail = `/uploads/materials/${files.thumbnail[0].filename}`;
    }

    await material.save();

    const updated = await Material.findById(material._id)
        .populate('uploaded_by', 'personal_info email role')
        .populate('class_id', 'class_name grade')
        .populate('subject_id', 'subject_name subject_code');

    res.status(200).json({
        success: true,
        message: 'Material updated successfully',
        data: updated
    });
});

// @desc    Mark all materials as viewed for current user
// @route   POST /api/materials/mark-viewed
// @access  Private
const markMaterialsViewed = asyncHandler(async (req, res) => {
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user._id, {
        last_materials_viewed: Date.now()
    });

    res.status(200).json({
        success: true,
        message: 'Materials marked as viewed'
    });
});

module.exports = {
    uploadMaterial,
    getMaterials,
    deleteMaterial,
    updateMaterial,
    markMaterialsViewed
};
