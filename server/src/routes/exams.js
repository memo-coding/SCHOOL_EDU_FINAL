const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');
const {
    createExam,
    getExamsByCourse,
    getIndependentExams,
    getExam,
    submitExam,
    updateExam,
    deleteExam,
    getMyResults,
    getExamResults,
    sendResultToWhatsApp,
    sendBulkResultsToWhatsApp,
    markExamsViewed
} = require('../controllers/examController');

router.use(protect);

router.post('/', authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), createExam);
router.get('/independent', getIndependentExams);
router.post('/mark-viewed', markExamsViewed);
router.get('/course/:courseId', getExamsByCourse);
router.get('/results/me', getMyResults);
router.get('/:id/results', authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), getExamResults);
router.post('/results/:resultId/whatsapp', authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), sendResultToWhatsApp);
router.post('/:id/results/whatsapp-bulk', authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), sendBulkResultsToWhatsApp);
router.post('/:id/submit', authorize(ROLES.STUDENT, ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), submitExam);
router.get('/:id', getExam);
router.put('/:id', authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), updateExam);
router.delete('/:id', authorize(ROLES.TEACHER, ROLES.ADMIN, ROLES.SUPER_ADMIN), deleteExam);

module.exports = router;
