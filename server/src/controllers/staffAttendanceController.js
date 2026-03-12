const { StaffAttendance, Staff, Notification } = require('../models');
const { getIO } = require('../socket');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Record daily attendance for staff
// @route   POST /api/staff/attendance
// @access  Admin/Super Admin
const recordStaffAttendance = asyncHandler(async (req, res) => {
    const { staff_id, date, check_in, check_out, status, notes } = req.body;

    const query = { staff_id, date: new Date(date), org_id: req.org_id };
    const update = { check_in, check_out, status, notes, org_id: req.org_id };

    // Update or Insert attendance record
    const attendance = await StaffAttendance.findOneAndUpdate(query, update, {
        new: true,
        upsert: true,
        runValidators: true
    });

    // Create and send notification
    try {
        const staff = await Staff.findOne({ _id: staff_id, org_id: req.org_id }).select('user_id');
        if (staff && staff.user_id) {
            const io = getIO();
            const notificationData = {
                recipient: staff.user_id,
                sender: req.user.id,
                titleEn: 'Attendance Recorded',
                titleAr: 'تسجيل حضور',
                messageEn: `Your attendance has been recorded for ${new Date(date).toLocaleDateString()} - Status: ${status}`,
                messageAr: `تم تسجيل حضورك بتاريخ ${new Date(date).toLocaleDateString()} - الحالة: ${status}`,
                type: 'info',
                org_id: req.org_id
            };

            const notification = await Notification.create(notificationData);

            if (io) {
                io.to(`user_${staff.user_id.toString()}`).emit('new_notification', {
                    ...notificationData,
                    _id: notification._id,
                    createdAt: notification.createdAt,
                    is_read: false
                });
            }
        }
    } catch (error) {
        console.error('Failed to send attendance notification:', error);
    }

    res.status(200).json({
        success: true,
        data: attendance
    });
});

// @desc    Get attendance logs
// @route   GET /api/staff/attendance
// @access  Admin/Super Admin
const getStaffAttendanceLogs = asyncHandler(async (req, res) => {
    const { startDate, endDate, staff_id, status } = req.query;

    const filter = { org_id: req.org_id };
    if (staff_id) filter.staff_id = staff_id;
    if (status) filter.status = status;
    if (startDate || endDate) {
        filter.date = {};
        if (startDate) filter.date.$gte = new Date(startDate);
        if (endDate) filter.date.$lte = new Date(endDate);
    }

    const attendance = await StaffAttendance.find(filter)
        .populate({
            path: 'staff_id',
            select: 'staff_code job_title department',
            populate: {
                path: 'user_id',
                select: 'personal_info'
            }
        })
        .sort({ date: -1 })
        .lean();

    res.status(200).json({
        success: true,
        data: attendance
    });
});

module.exports = {
    recordStaffAttendance,
    getStaffAttendanceLogs
};
