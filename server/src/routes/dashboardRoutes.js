const express = require('express');
const router = express.Router();
const { getDashboardStats, getAttendanceStats, getSystemActivities } = require('../controllers/dashboardController');
const { getSetting, updateSetting, uploadSettingAvatar } = require('../controllers/settingController');
const { protect, authorize } = require('../middleware/auth');
const profileUpload = require('../middleware/profileUpload');
const { ROLES } = require('../config/constants');

router.get('/stats', protect, getDashboardStats);
router.get('/attendance-stats', protect, getAttendanceStats);
router.get('/activities', protect, authorize(ROLES.SYSTEM_OWNER, ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT), getSystemActivities);
router.get('/settings/:key', protect, getSetting);
router.post('/settings/upload', protect, authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), profileUpload.single('profile_picture'), uploadSettingAvatar);
router.post('/settings', protect, authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN), updateSetting);

module.exports = router;
