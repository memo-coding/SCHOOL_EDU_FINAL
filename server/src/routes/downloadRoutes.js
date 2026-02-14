const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const mime = require('mime-types');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Custom middleware to protect download routes with token in query param support
const protectDownload = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    } else if (req.query.token) {
        token = req.query.token;
    }

    if (!token) {
        console.log('Download access denied: No token provided');
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id);

        if (!req.user) {
            console.log('Download access denied: User not found');
            return res.status(401).json({
                success: false,
                message: 'User not found'
            });
        }
        next();
    } catch (error) {
        console.log('Download access denied: Invalid token', error.message);
        return res.status(401).json({
            success: false,
            message: 'Not authorized to access this route'
        });
    }
};

// Apply auth middleware
router.use(protectDownload);

// Helper to safely get file path
const getSafeFilePath = (relativePath) => {
    const uploadsDir = path.join(__dirname, '../../public/uploads');
    // Decode URI component in case client sends encoded path
    const decodedPath = decodeURIComponent(relativePath);
    const filePath = path.join(uploadsDir, decodedPath);
    const resolvedPath = path.resolve(filePath);

    if (!resolvedPath.startsWith(uploadsDir)) {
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

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ success: false, message: 'File not found' });
        }

        const stat = fs.statSync(filePath);
        const mimeType = mime.lookup(filePath) || 'application/octet-stream';
        const filename = path.basename(filePath);

        res.setHeader('Content-Type', mimeType);
        res.setHeader('Content-Length', stat.size);
        res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`);
        res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for performance
        res.setHeader('Accept-Ranges', 'bytes');

        const fileStream = fs.createReadStream(filePath);
        fileStream.pipe(res);

        fileStream.on('error', (error) => {
            console.error('File stream error:', error);
            if (!res.headersSent) res.status(500).end();
        });

    } catch (error) {
        console.error('View error:', error);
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
            console.error('Download stream error:', error);
            if (!res.headersSent) res.status(500).end();
        });

    } catch (error) {
        console.error('Download error:', error);
        if (!res.headersSent) res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
