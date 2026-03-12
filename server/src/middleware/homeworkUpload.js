const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure directories exist
const homeworkDir = path.join(__dirname, '../../public/uploads/homework');
const submissionsDir = path.join(__dirname, '../../public/uploads/homework/submissions');

if (!fs.existsSync(homeworkDir)) {
    fs.mkdirSync(homeworkDir, { recursive: true });
}
if (!fs.existsSync(submissionsDir)) {
    fs.mkdirSync(submissionsDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Use submissions folder for student submissions
        const isSubmission = req.path.includes('/submit');
        cb(null, isSubmission ? submissionsDir : homeworkDir);
    },
    filename: function (req, file, cb) {
        // Unique filename: timestamp-random-originalName
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        const baseName = path.basename(file.originalname, ext)
            .replace(/[^a-zA-Z0-9]/g, '_')
            .substring(0, 50);
        cb(null, `${uniqueSuffix}-${baseName}${ext}`);
    }
});

// File filter
const fileFilter = (req, file, cb) => {
    // Allow common document types, images, and archives
    const allowedExtensions = /jpeg|jpg|png|gif|webp|pdf|doc|docx|xls|xlsx|ppt|pptx|txt|zip|rar|7z|mp4|mp3/;
    const allowedMimeTypes = /image|pdf|msword|officedocument|text\/plain|video|audio|zip|rar|x-7z-compressed/;

    const extname = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedMimeTypes.test(file.mimetype);

    if (extname || mimetype) {
        return cb(null, true);
    } else {
        cb(new Error('File type not allowed. Allowed: images, documents, PDFs, archives, audio/video'));
    }
};

// Initial multer instance
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 100 * 1024 * 1024, // 100MB per file
        files: 5 // Max 5 files per request
    },
    fileFilter: fileFilter
});

// Wrapper for Express 5 compatibility to ensure 'next' is always a function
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
    },
    any: () => (req, res, next) => {
        upload.any()(req, res, (err) => {
            if (err) return next(err);
            next();
        });
    }
};

module.exports = safeUpload;
