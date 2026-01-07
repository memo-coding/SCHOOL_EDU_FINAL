const { Schedule, Class, Subject, Teacher } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get schedules with filters
// @route   GET /api/schedules
// @access  Protected
const getSchedules = asyncHandler(async (req, res) => {
    const { class_id, day, teacher_id } = req.query;
    const filter = {};

    if (class_id) filter.class_id = class_id;
    if (day) filter.day = day;
    if (teacher_id) filter.teacher_id = teacher_id;

    const schedules = await Schedule.find(filter)
        .populate('subject_id', 'name code')
        .populate({
            path: 'teacher_id',
            populate: { path: 'user_id', select: 'personal_info.first_name personal_info.last_name' }
        })
        .populate('class_id', 'class_name grade section');

    res.status(200).json({
        success: true,
        count: schedules.length,
        data: schedules
    });
});

// @desc    Create a schedule entry
// @route   POST /api/schedules
// @access  Protected (Admin/Supervisor)
const createScheduleEntry = asyncHandler(async (req, res) => {
    const schedule = await Schedule.create(req.body);

    res.status(201).json({
        success: true,
        data: schedule
    });
});

// @desc    Update a schedule entry
// @route   PUT /api/schedules/:id
// @access  Protected (Admin/Supervisor)
const updateScheduleEntry = asyncHandler(async (req, res) => {
    let schedule = await Schedule.findById(req.params.id);

    if (!schedule) {
        return res.status(404).json({
            success: false,
            message: 'Schedule entry not found'
        });
    }

    schedule = await Schedule.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        success: true,
        data: schedule
    });
});

// @desc    Delete a schedule entry
// @route   DELETE /api/schedules/:id
// @access  Protected (Admin/Supervisor)
const deleteScheduleEntry = asyncHandler(async (req, res) => {
    const schedule = await Schedule.findById(req.params.id);

    if (!schedule) {
        return res.status(404).json({
            success: false,
            message: 'Schedule entry not found'
        });
    }

    await schedule.deleteOne();

    res.status(200).json({
        success: true,
        data: {}
    });
});

module.exports = {
    getSchedules,
    createScheduleEntry,
    updateScheduleEntry,
    deleteScheduleEntry
};
