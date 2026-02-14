const { Certificate, Student, Exam, User } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

/**
 * @desc    Get all pending certificates
 * @route   GET /api/certificates/pending
 * @access  Admin
 */
const getPendingCertificates = asyncHandler(async (req, res) => {
    const certificates = await Certificate.find({ status: 'PENDING' })
        .populate({
            path: 'student_id',
            populate: { path: 'user_id', select: 'personal_info username' }
        })
        .populate('exam_id', 'title subject_id')
        .sort({ createdAt: -1 })
        .lean();

    // Flatten structure for frontend: move user_id fields to student_id level
    const flattened = certificates.map(cert => {
        if (cert.student_id && cert.student_id.user_id) {
            const { user_id, ...studentData } = cert.student_id;
            return {
                ...cert,
                student_id: {
                    ...studentData,
                    ...user_id
                }
            };
        }
        return cert;
    });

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
    const certificates = await Certificate.find({ status: 'ISSUED' })
        .populate({
            path: 'student_id',
            populate: { path: 'user_id', select: 'personal_info username' }
        })
        .populate('exam_id', 'title')
        .populate('issued_by', 'personal_info username')
        .sort({ issued_at: -1 })
        .lean();

    // Flatten structure for frontend
    const flattened = certificates.map(cert => {
        if (cert.student_id && cert.student_id.user_id) {
            const { user_id, ...studentData } = cert.student_id;
            return {
                ...cert,
                student_id: {
                    ...studentData,
                    ...user_id
                }
            };
        }
        return cert;
    });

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
    const certificate = await Certificate.findById(req.params.id);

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
    const student = await Student.findOne({ user_id: req.user._id });
    if (!student) throw new AppError('Student profile not found', 404);

    const certificates = await Certificate.find({
        student_id: student._id,
        status: 'ISSUED'
    })
        .populate('exam_id', 'title')
        .sort({ issued_at: -1 });

    res.status(200).json({
        success: true,
        data: certificates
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

    res.status(201).json({
        success: true,
        message: 'Manual certificate created successfully',
        data: certificate
    });
});

module.exports = {
    getPendingCertificates,
    getIssuedCertificates,
    issueCertificate,
    getMyCertificates,
    createManualCertificate
};
