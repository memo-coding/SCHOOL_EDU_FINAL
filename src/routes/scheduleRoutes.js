const express = require('express');
const router = express.Router();
const {
    getSchedules,
    createScheduleEntry,
    updateScheduleEntry,
    deleteScheduleEntry
} = require('../controllers/scheduleController');
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');
const { scheduleValidators } = require('../middleware/validators');

router.use(protect);

router
    .route('/')
    .get(getSchedules)
    .post(authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SUPERVISOR), scheduleValidators.create, createScheduleEntry);

router
    .route('/:id')
    .put(authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SUPERVISOR), scheduleValidators.update, updateScheduleEntry)
    .delete(authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.SUPERVISOR), deleteScheduleEntry);

module.exports = router;
