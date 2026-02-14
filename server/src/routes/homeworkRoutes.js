const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');
const upload = require('../middleware/homeworkUpload');
const {
    createHomework,
    getHomework,
    getHomeworkById,
    updateHomework,
    deleteHomework,
    submitHomework,
    gradeSubmission,
    archiveOldHomework
} = require('../controllers/homeworkController');

// Apply auth middleware to all routes
router.use(protect);

// Homework CRUD routes
router.route('/')
    .get(getHomework)
    .post(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), upload.array('attachments', 5), createHomework);

router.route('/archive')
    .post(authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), archiveOldHomework);

router.route('/:id')
    .get(getHomeworkById)
    .put(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), upload.array('attachments', 5), updateHomework)
    .delete(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), deleteHomework);

// Submission routes
router.route('/:id/submit')
    .post(authorize(ROLES.STUDENT), upload.array('files', 5), submitHomework);

router.route('/:id/submissions/:subId/grade')
    .put(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), gradeSubmission);

module.exports = router;
