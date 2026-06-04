const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const mime = require('mime-types');
const jwt = require('jsonwebtoken');
const { User, Course, Student } = require('../models');
const logger = require('../utils/logger');

// Custom middleware to protect download routes with token in query param support
const protectDownload = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    } else if (req.query.token) {
        token = req.query.token;
    }

    if (!token) {
        logger.info('Download access denied: No token provided');
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id);

        if (!req.user) {
            logger.info('Download access denied: User not found');
            return res.status(401).json({
                success: false,
                message: 'User not found'
            });
        }
        next();
    } catch (error) {
        logger.info('Download access denied: Invalid token', error.message);
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }
};

// Apply auth middleware
router.use(protectDownload);

/**
 * Check if a student has access to a material file.
 * If the file belongs to a paid course the student hasn't purchased, deny access.
 */
const checkMaterialAccess = async (req, relativePath) => {
    const user = req.user;
    // Only enforce for students
    if (!user || user.role !== 'student') return true;

    // Only check files inside the materials folder
    if (!relativePath.includes('materials/')) return true;

    try {
        const student = await Student.findOne({ user_id: user._id });
        if (!student) return false;

        // Find which course this material belongs to
        const course = await Course.findOne({
            'materials.url': { $regex: relativePath.replace(/^\/?/, '') },
            is_free: false
        });

        // Also check by file_path
        const courseByFilePath = await Course.findOne({
            'materials.file_path': { $regex: relativePath.replace(/^\/?/, '') },
            is_free: false
        });

        const paidCourse = course || courseByFilePath;
        if (!paidCourse) return true; // Material is from a free course or not found, allow

        // Check if student has paid
        const hasPaid = paidCourse.paid_students?.some(
            ps => ps.student_id?.toString() === student._id?.toString()
        );
        return !!hasPaid;
    } catch (err) {
        logger.error('[Access Check] Error checking material access:', err.message);
        return false;
    }
};

// Helper to safely get file path
const getSafeFilePath = (relativePath) => {
    const uploadsDir = path.join(__dirname, '../../public/uploads');

    // Decode URI component in case client sends encoded path
    let decodedPath = decodeURIComponent(relativePath);

    // If the path starts with /uploads/ or uploads/, strip it as we're appending to uploadsDir
    decodedPath = decodedPath.replace(/^\/?uploads\//, '');

    // Also remove leading slash if any after stripping uploads
    decodedPath = decodedPath.replace(/^\//, '');

    const filePath = path.join(uploadsDir, decodedPath);
    const resolvedPath = path.resolve(filePath);

    // Security check: ensure the file is inside the uploads directory
    if (!resolvedPath.startsWith(uploadsDir)) {
        logger.warn(`Security alert: Attempted access outside uploads directory: ${resolvedPath}`);
        return null;
    }
    return resolvedPath;
};

// @desc    View a file inline (for images, PDFs, videos)
// @route   GET /api/download/view/*filepath
// @access  Private
router.get('/view/*filepath', async (req, res) => {
    try {
        // Express 5 wildcard parameter returns an array of segments
        const relativePath = Array.isArray(req.params.filepath)
            ? req.params.filepath.join('/')
            : req.params.filepath;

        if (!relativePath) {
            return res.status(400).json({ success: false, message: 'File path required' });
        }

        const filePath = getSafeFilePath(relativePath);

        if (!filePath) {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }

        // Check course material access for students
        const hasAccess = await checkMaterialAccess(req, relativePath);
        if (!hasAccess) {
            return res.status(403).json({ success: false, message: 'Purchase this course to access its content' });
        }

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ success: false, message: 'File not found' });
        }

        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('Access-Control-Allow-Origin', '*'); // Allow cross-origin for video assets

        const stat = fs.statSync(filePath);
        const mimeType = mime.lookup(filePath) || 'application/octet-stream';
        const filename = path.basename(filePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        logger.info(`[DOWNLOAD] View request for: ${relativePath} | Range: ${range || 'none'} | Size: ${fileSize}`);

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

            if (start >= fileSize) {
                res.status(416).send('Requested range not satisfiable\n' + start + ' >= ' + fileSize);
                return;
            }

            const chunksize = (end - start) + 1;
            const file = fs.createReadStream(filePath, { start, end });
            const head = {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize,
                'Content-Type': mimeType,
                'Content-Disposition': `inline; filename="${encodeURIComponent(filename)}"`,
                'Cache-Control': 'no-cache'
            };

            res.writeHead(206, head);
            file.pipe(res);
        } else {
            const head = {
                'Content-Length': fileSize,
                'Content-Type': mimeType,
                'Content-Disposition': `inline; filename="${encodeURIComponent(filename)}"`,
                'Cache-Control': 'public, max-age=31536000',
                'Accept-Ranges': 'bytes'
            };
            res.writeHead(200, head);
            fs.createReadStream(filePath).pipe(res);
        }

    } catch (error) {
        logger.error('View error:', error);
        if (!res.headersSent) res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @desc    Download a file (forced attachment)
// @route   GET /api/download/*filepath
// @access  Private
router.get('/*filepath', async (req, res) => {
    try {
        // Express 5 wildcard parameter returns an array of segments
        const relativePath = Array.isArray(req.params.filepath)
            ? req.params.filepath.join('/')
            : req.params.filepath;

        if (!relativePath) {
            return res.status(400).json({ success: false, message: 'File path required' });
        }

        const filePath = getSafeFilePath(relativePath);
        if (!filePath) {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }

        // Check course material access for students
        const hasAccess = await checkMaterialAccess(req, relativePath);
        if (!hasAccess) {
            return res.status(403).json({ success: false, message: 'Purchase this course to access its content' });
        }

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ success: false, message: 'File not found' });
        }

        const stat = fs.statSync(filePath);
        const mimeType = mime.lookup(filePath) || 'application/octet-stream';
        const filename = path.basename(filePath);

        res.setHeader('Content-Type', mimeType);
        res.setHeader('Content-Length', stat.size);
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
        res.setHeader('Cache-Control', 'public, max-age=31536000');

        const fileStream = fs.createReadStream(filePath);
        fileStream.pipe(res);

        fileStream.on('error', (error) => {
            logger.error('Download stream error:', error);
            if (!res.headersSent) res.status(500).end();
        });

    } catch (error) {
        logger.error('Download error:', error);
        if (!res.headersSent) res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
