const express = require('express');
const router = express.Router();
const { getDashboardStats, getAttendanceStats } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.get('/stats', protect, getDashboardStats);
router.get('/attendance-stats', protect, getAttendanceStats);

module.exports = router;
