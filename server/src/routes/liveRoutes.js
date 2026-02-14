const express = require('express');
const router = express.Router();
const {
    getSessions,
    createSession,
    startSession,
    endSession,
    deleteSession,
    joinSession,
    updateNotes
} = require('../controllers/liveController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
    .get(getSessions)
    .post(authorize('teacher', 'admin', 'super_admin'), createSession);

router.patch('/:id/start', authorize('teacher', 'admin', 'super_admin'), startSession);
router.patch('/:id/end', authorize('teacher', 'admin', 'super_admin'), endSession);
router.patch('/:id/notes', authorize('teacher'), updateNotes);
router.get('/:id/join', joinSession);
router.delete('/:id', authorize('teacher', 'admin', 'super_admin'), deleteSession);

module.exports = router;
