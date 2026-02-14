const express = require('express');
const router = express.Router();
const { startShift, endShift, recordExpense, getCurrentShift, updateExpense, deleteExpense, getShiftHistory, getFlaggedShifts } = require('../controllers/financeController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/shifts/history', authorize('super_admin'), getShiftHistory);
router.get('/shifts/flagged', authorize('super_admin'), getFlaggedShifts);
router.post('/shifts/start', authorize('admin', 'super_admin'), startShift);
router.post('/shifts/end', authorize('admin', 'super_admin'), endShift);
router.get('/shifts/current', authorize('admin', 'super_admin'), getCurrentShift);
router.post('/expenses', authorize('admin', 'super_admin'), recordExpense);
router.put('/expenses/:id', authorize('admin', 'super_admin'), updateExpense);
router.delete('/expenses/:id', authorize('admin', 'super_admin'), deleteExpense);

module.exports = router;
