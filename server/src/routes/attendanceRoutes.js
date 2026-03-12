const express = require('express');
const router = express.Router();
const { recordAttendance, getAttendanceLogs } = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

router.use(protect);

router.route('/')
    .get(authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER), getAttendanceLogs)
    .post(authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER), recordAttendance);

module.exports = router;
