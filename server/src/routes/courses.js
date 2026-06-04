const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');
const { createCourse, getCourses, addMaterial, updateMaterial, deleteMaterial, recordCoursePayment, updateCourse, deleteCourse, markCoursesViewed, checkoutCourse } = require('../controllers/courseController');
const upload = require('../middleware/upload');

const { nestedRouter: videoCommentRouter } = require('./videoCommentRoutes');

// Base route: /api/courses

router.use(protect);

router.use('/:courseId/materials/:materialId/comments', videoCommentRouter);

router.route('/')
    .post(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), upload.single('thumbnail'), createCourse)
    .get(getCourses);

router.post('/mark-viewed', markCoursesViewed);

router.route('/:id/materials')
    .post(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), upload.fields([
        { name: 'file', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 }
    ]), addMaterial);

router.route('/:courseId/materials/:materialId')
    .put(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), upload.fields([
        { name: 'file', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 }
    ]), updateMaterial)
    .delete(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), deleteMaterial);

router.post('/:id/checkout', authorize(ROLES.STUDENT), checkoutCourse);

router.route('/:id')
    .put(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), upload.single('thumbnail'), updateCourse)
    .delete(authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), deleteCourse);

router.route('/:id/pay')
    .post(authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN), recordCoursePayment);

module.exports = router;
