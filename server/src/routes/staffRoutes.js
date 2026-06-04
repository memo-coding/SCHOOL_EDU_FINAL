const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');
const {
    getStaffList,
    getStaffDetails,
    createStaff,
    updateStaff,
    deleteStaff,
    getStaffStats
} = require('../controllers/staffController');
const {
    recordStaffAttendance,
    getStaffAttendanceLogs
} = require('../controllers/staffAttendanceController');
const {
    applyAdjustment,
    generatePayroll,
    getPayrollHistory,
    updatePayrollStatus,
    getUnpaidSalariesSummary
} = require('../controllers/staffPayrollController');

// All staff routes require authentication and Admin/Super Admin role
router.use(protect);
router.use(authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN));

// Core Staff Management
router.get('/', authorize(ROLES.SUPER_ADMIN), getStaffList);
router.get('/stats', authorize(ROLES.SUPER_ADMIN), getStaffStats);
router.get('/:id', authorize(ROLES.SUPER_ADMIN), getStaffDetails);
router.post('/', authorize(ROLES.SUPER_ADMIN), createStaff);
router.put('/:id', authorize(ROLES.SUPER_ADMIN), updateStaff);
router.delete('/:id', authorize(ROLES.SUPER_ADMIN), deleteStaff);

// Attendance (Open to both Admin and Super Admin)
router.get('/attendance/logs', getStaffAttendanceLogs);
router.post('/attendance/record', recordStaffAttendance);

// Payroll & Adjustments (Restrict to Super Admin)
router.get('/payroll/history', authorize(ROLES.SUPER_ADMIN), getPayrollHistory);
router.get('/payroll/unpaid-summary', authorize(ROLES.SUPER_ADMIN), getUnpaidSalariesSummary);
router.post('/payroll/generate', authorize(ROLES.SUPER_ADMIN), generatePayroll);
router.put('/payroll/:id', authorize(ROLES.SUPER_ADMIN), updatePayrollStatus);
router.post('/adjustments', authorize(ROLES.SUPER_ADMIN), applyAdjustment);

module.exports = router;
