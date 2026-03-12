const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure directory exists
const uploadDir = path.join(__dirname, '../../public/uploads/materials');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Unique filename: timestamp-originalName
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

// File filter (Optional: restrict types)
const fileFilter = (req, file, cb) => {
    // Allow videos, pdfs, images, docs, text files, and audio
    const allowedExtensions = /jpeg|jpg|png|gif|webp|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|mp4|webm|mkv|mp3/;
    const allowedMimeTypes = /image|pdf|msword|officedocument|text\/plain|video|audio/;

    const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedMimeTypes.test(file.mimetype);

    if (extname || mimetype) {
        return cb(null, true);
    } else {
        cb(new Error('Error: File type not allowed!'));
    }
};

// Initial multer instance
const upload = multer({
    storage: storage,
    limits: { fileSize: 500 * 1024 * 1024 }, // 500MB limit
    fileFilter: fileFilter
});

// Wrapper for Express 5 compatibility
const safeUpload = {
    array: (field, max) => (req, res, next) => {
        upload.array(field, max)(req, res, (err) => {
            if (err) return next(err);
            next();
        });
    },
    single: (field) => (req, res, next) => {
        upload.single(field)(req, res, (err) => {
            if (err) return next(err);
            next();
        });
    },
    fields: (fields) => (req, res, next) => {
        upload.fields(fields)(req, res, (err) => {
            if (err) return next(err);
            next();
        });
    }
    // Add other methods if needed, but these are primary ones used
};

module.exports = safeUpload;
