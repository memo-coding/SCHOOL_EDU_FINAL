const { Certificate, Student, Exam, User } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

/**
 * Helper to flatten student_id.user_id fields to student_id level
 */
const flattenCertificate = (cert) => {
    if (!cert) return cert;

    // Use toObject() if it exists (Mongoose doc), otherwise assume it's already leaned/plain
    const certObj = cert.toObject ? cert.toObject() : { ...cert };

    if (certObj.student_id && typeof certObj.student_id === 'object') {
        const student = certObj.student_id;
        // If student has user_id populated, flatten it
        if (student.user_id && typeof student.user_id === 'object') {
            const user = student.user_id;
            // Merge user fields into student object
            certObj.student_id = {
                ...student,
                ...user,
                // Ensure first_name/last_name are available at student_id level
                first_name: user.personal_info?.first_name,
                last_name: user.personal_info?.last_name,
            };
            delete certObj.student_id.user_id;
        }
    }
    return certObj;
};

/**
 * @desc    Get all pending certificates
 * @route   GET /api/certificates/pending
 * @access  Admin
 */
const getPendingCertificates = asyncHandler(async (req, res) => {
    const certificates = await Certificate.find({ status: 'PENDING', org_id: req.org_id })
        .populate({
            path: 'student_id',
            populate: { path: 'user_id', select: 'personal_info username' }
        })
        .populate('exam_id', 'title subject_id')
        .sort({ createdAt: -1 })
        .lean();

    // Flatten structure for frontend
    const flattened = certificates.map(flattenCertificate);

    res.status(200).json({
        success: true,
        data: flattened
    });
});

/**
 * @desc    Get all issued certificates
 * @route   GET /api/certificates/issued
 * @access  Admin/Super Admin
 */
const getIssuedCertificates = asyncHandler(async (req, res) => {
    const certificates = await Certificate.find({ status: 'ISSUED', org_id: req.org_id })
        .populate({
            path: 'student_id',
            populate: { path: 'user_id', select: 'personal_info username' }
        })
        .populate('exam_id', 'title')
        .populate('issued_by', 'personal_info username')
        .sort({ issued_at: -1 })
        .lean();

    // Flatten structure for frontend
    const flattened = certificates.map(flattenCertificate);

    res.status(200).json({
        success: true,
        data: flattened
    });
});

/**
 * @desc    Issue a pending certificate
 * @route   POST /api/certificates/:id/issue
 * @access  Admin
 */
const issueCertificate = asyncHandler(async (req, res) => {
    const certificate = await Certificate.findOne({ _id: req.params.id, org_id: req.org_id });

    if (!certificate) {
        throw new AppError('Certificate not found', 404);
    }

    if (certificate.status === 'ISSUED') {
        throw new AppError('Certificate is already issued', 400);
    }

    certificate.status = 'ISSUED';
    certificate.issued_by = req.user._id;
    certificate.issued_at = new Date();

    // expiry date 1 year from now
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 1);
    certificate.expiry_date = expiry;

    await certificate.save();

    res.status(200).json({
        success: true,
        message: 'Certificate issued successfully',
        data: certificate
    });
});

/**
 * @desc    Get my certificates (Student)
 * @route   GET /api/certificates/me
 * @access  Student
 */
const getMyCertificates = asyncHandler(async (req, res) => {
    const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (!student) throw new AppError('Student profile not found', 404);

    const certificates = await Certificate.find({
        student_id: student._id,
        org_id: req.org_id,
        status: 'ISSUED'
    })
        .populate({
            path: 'student_id',
            populate: { path: 'user_id', select: 'personal_info username' }
        })
        .populate('exam_id', 'title')
        .sort({ issued_at: -1 })
        .lean();

    const flattened = certificates.map(flattenCertificate);

    res.status(200).json({
        success: true,
        data: flattened
    });
});

/**
 * @desc    Create a manual certificate
 * @route   POST /api/certificates/manual
 * @access  Admin/Super Admin
 */
const createManualCertificate = asyncHandler(async (req, res) => {
    const { student_id, title, grade_achieved, score_percentage, department, job_title, template } = req.body;

    if (!student_id || !title) {
        throw new AppError('Student and Title are required', 400);
    }

    const certificate = await Certificate.create({
        student_id,
        org_id: req.org_id,
        title,
        status: 'ISSUED',
        issued_by: req.user._id,
        issued_at: new Date(),
        metadata: {
            grade_achieved,
            score_percentage,
            department,
            job_title,
            template: template || 'classic'
        }
    });

    const populatedCertificate = await Certificate.findById(certificate._id)
        .populate({
            path: 'student_id',
            populate: { path: 'user_id', select: 'personal_info username' }
        })
        .populate('exam_id', 'title')
        .lean();

    res.status(201).json({
        success: true,
        message: 'Manual certificate created successfully',
        data: flattenCertificate(populatedCertificate)
    });
});

/**
 * @desc    Get a single certificate by ID
 * @route   GET /api/certificates/:id
 * @access  Private
 */
const getCertificateById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Validate ObjectId to prevent CastError from catch-all route hit with non-IDs (e.g. /pending by unauthorized user)
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
        throw new AppError('Invalid certificate ID format', 400);
    }

    const certificate = await Certificate.findOne({
        _id: id,
        org_id: req.org_id
    })
        .populate({
            path: 'student_id',
            populate: { path: 'user_id', select: 'personal_info username' }
        })
        .populate('exam_id', 'title')
        .populate('issued_by', 'personal_info username')
        .lean();

    if (!certificate) {
        throw new AppError('Certificate not found', 404);
    }

    // Authorization check: Student can only see their own certificate
    if (req.user.role === 'STUDENT') {
        const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!student || certificate.student_id._id.toString() !== student._id.toString()) {
            throw new AppError('Not authorized to view this certificate', 403);
        }
    }

    res.status(200).json({
        success: true,
        data: flattenCertificate(certificate)
    });
});

/**
 * @desc    Delete a certificate
 * @route   DELETE /api/certificates/:id
 * @access  Admin
 */
const deleteCertificate = asyncHandler(async (req, res) => {
    const certificate = await Certificate.findOne({ _id: req.params.id, org_id: req.org_id });

    if (!certificate) {
        throw new AppError('Certificate not found', 404);
    }

    await Certificate.findByIdAndDelete(req.params.id);

    res.status(200).json({
        success: true,
        message: 'Certificate deleted successfully'
    });
});

module.exports = {
    getPendingCertificates,
    getIssuedCertificates,
    issueCertificate,
    getMyCertificates,
    createManualCertificate,
    getCertificateById,
    deleteCertificate
};
