const mongoose = require('mongoose');
const { Staff, StaffPayroll, StaffAdjustment, StaffAttendance, Notification, Setting } = require('../models');
const { getIO } = require('../socket');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { ADJUSTMENT_TYPES } = require('../config/constants');
const logger = require('../utils/logger');

// @desc    Apply a bonus or penalty to staff
// @route   POST /api/staff/adjustments
// @access  Admin/Super Admin
const applyAdjustment = asyncHandler(async (req, res) => {
    const { staff_id, type, amount, reason, date } = req.body;

    const adjustment = await StaffAdjustment.create({
        staff_id,
        org_id: req.org_id,
        type,
        amount,
        reason,
        date: date || Date.now()
    });

    // Create and send notification
    try {
        const staff = await Staff.findOne({ _id: staff_id, org_id: req.org_id }).select('user_id');
        if (staff && staff.user_id) {
            const io = getIO();
            const isBonus = type === 'bonus';
            const notificationData = {
                recipient: staff.user_id,
                sender: req.user.id,
                titleEn: isBonus ? 'New Bonus' : 'New Penalty',
                titleAr: isBonus ? 'مكافأة جديدة' : 'خصم جديد',
                messageEn: isBonus
                    ? `A bonus of ${amount} has been added - Reason: ${reason}`
                    : `A penalty of ${amount} has been applied - Reason: ${reason}`,
                messageAr: isBonus
                    ? `تم إضافة مكافأة بقيمة ${amount} - السبب: ${reason}`
                    : `تم إضافة خصم بقيمة ${amount} - السبب: ${reason}`,
                type: isBonus ? 'success' : 'warning',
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
        logger.error('Failed to send adjustment notification:', error);
    }

    res.status(201).json({
        success: true,
        data: adjustment
    });
});

// @desc    Generate monthly payroll for all staff or specific staff
// @route   POST /api/staff/payroll/generate
// @access  Admin/Super Admin
const generatePayroll = asyncHandler(async (req, res) => {
    const { month, year, staff_id } = req.body;

    // Filter staff to process
    const staffFilter = { status: 'active', org_id: req.org_id };
    if (staff_id) staffFilter._id = staff_id;

    const staffMembers = await Staff.find(staffFilter);
    const payrolls = [];

    // Fetch absent deduction multiplier setting
    const multiplierSetting = await Setting.findOne({ key: 'absent_deduction_multiplier' });
    const multiplier = multiplierSetting && multiplierSetting.value ? parseFloat(multiplierSetting.value) : 1;

    for (const staff of staffMembers) {
        // Find pending adjustments for this staff
        const pendingAdjustments = await StaffAdjustment.find({
            staff_id: staff._id,
            org_id: req.org_id,
            applied_to_payroll: false,
            status: 'applied'
        });

        let total_bonuses = 0;
        let total_penalties = 0;
        const adjustmentIds = [];

        pendingAdjustments.forEach(adj => {
            if (adj.type === ADJUSTMENT_TYPES.BONUS) {
                total_bonuses += adj.amount;
            } else {
                total_penalties += adj.amount;
            }
            adjustmentIds.push(adj._id);
        });

        // Simple absence deduction logic (e.g., deduct 1/30 of base salary per absent day)
        // Calculating for the specified month
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);

        const absences = await StaffAttendance.countDocuments({
            staff_id: staff._id,
            org_id: req.org_id,
            date: { $gte: startDate, $lte: endDate },
            status: 'absent'
        });

        const dailyRate = staff.basic_salary / 30;
        const absent_deductions = parseFloat((absences * dailyRate * multiplier).toFixed(2));

        const net_salary = (staff.basic_salary + (staff.allowances || 0) + total_bonuses) - total_penalties - absent_deductions;

        try {
            // Create payroll record
            const payroll = await StaffPayroll.findOneAndUpdate(
                { staff_id: staff._id, month, year, org_id: req.org_id },
                {
                    base_salary: staff.basic_salary,
                    total_bonuses,
                    total_penalties,
                    absent_deductions,
                    net_salary,
                    adjustments: adjustmentIds,
                    status: 'pending',
                    org_id: req.org_id
                },
                { upsert: true, new: true, runValidators: true }
            );

            // Mark adjustments as applied
            await StaffAdjustment.updateMany(
                { _id: { $in: adjustmentIds }, org_id: req.org_id },
                { applied_to_payroll: true }
            );

            payrolls.push(payroll);

            // Notify staff member
            try {
                const io = getIO();
                const isCleanPayroll = total_bonuses === 0 && total_penalties === 0 && absent_deductions === 0;
                const notificationData = {
                    recipient: staff.user_id,
                    sender: req.user.id,
                    titleEn: isCleanPayroll ? '🎉 Full Salary — No Deductions!' : 'Payroll Generated',
                    titleAr: isCleanPayroll ? '🎉 راتب كامل — بدون خصومات!' : 'تم إصدار كشف الراتب',
                    messageEn: isCleanPayroll
                        ? `Great news! Your payroll for ${month}/${year} has been generated with no bonuses, penalties, or absent deductions. Full Net Salary: ${net_salary}`
                        : `Your payroll for ${month}/${year} has been generated. Net Salary: ${net_salary}`,
                    messageAr: isCleanPayroll
                        ? `بشرى سارة! تم إصدار كشف راتبك لشهر ${month}/${year} بدون مكافآت أو خصومات أو استقطاعات غياب. الراتب الصافي: ${net_salary}`
                        : `تم إصدار كشف الراتب الخاص بك لشهر ${month}/${year}. الراتب الصافي: ${net_salary}`,
                    type: isCleanPayroll ? 'success' : 'info',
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
            } catch (notifyErr) {
                logger.error(`Failed to notify staff ${staff.staff_code} about payroll:`, notifyErr.message);
            }
        } catch (err) {
            logger.error(`Failed to generate payroll for staff ${staff.staff_code}:`, err.message);
        }
    }

    res.status(200).json({
        success: true,
        data: payrolls,
        message: `Successfully generated ${payrolls.length} payroll records.`
    });
});

// @desc    Get payroll history
// @route   GET /api/staff/payroll
// @access  Admin/Super Admin
const getPayrollHistory = asyncHandler(async (req, res) => {
    const { month, year, staff_id, status } = req.query;

    const filter = { org_id: req.org_id };
    if (month) filter.month = parseInt(month);
    if (year) filter.year = parseInt(year);
    if (staff_id) filter.staff_id = staff_id;
    if (status) filter.status = status;

    const payrolls = await StaffPayroll.find(filter)
        .populate({
            path: 'staff_id',
            select: 'staff_code job_title department',
            populate: {
                path: 'user_id',
                select: 'personal_info'
            }
        })
        .sort({ year: -1, month: -1 })
        .lean();

    res.status(200).json({
        success: true,
        data: payrolls
    });
});

// @desc    Update payroll status (e.g., mark as paid)
// @route   PUT /api/staff/payroll/:id
// @access  Admin/Super Admin
const updatePayrollStatus = asyncHandler(async (req, res) => {
    const { status, payment_date, payment_method } = req.body;

    const payroll = await StaffPayroll.findOneAndUpdate({ _id: req.params.id, org_id: req.org_id }, {
        status,
        payment_date: payment_date || (status === 'paid' ? Date.now() : undefined),
        payment_method
    }, { new: true, runValidators: true });

    if (!payroll) {
        throw new AppError('Payroll record not found', 404);
    }

    res.status(200).json({
        success: true,
        data: payroll
    });
});

const getUnpaidSalariesSummary = asyncHandler(async (req, res) => {
    const filter = { org_id: req.org_id, status: 'pending' };

    const summary = await StaffPayroll.aggregate([
        { $match: { org_id: new mongoose.Types.ObjectId(req.org_id), status: 'pending' } },
        {
            $group: {
                _id: null,
                total_unpaid: { $sum: '$net_salary' },
                count: { $sum: 1 }
            }
        }
    ]);

    const recent = await StaffPayroll.find(filter)
        .populate({
            path: 'staff_id',
            select: 'staff_code job_title department',
            populate: { path: 'user_id', select: 'personal_info' }
        })
        .sort({ year: -1, month: -1 })
        .limit(20)
        .lean();

    res.status(200).json({
        success: true,
        data: {
            total_unpaid: summary[0]?.total_unpaid || 0,
            count: summary[0]?.count || 0,
            recent
        }
    });
});

module.exports = {
    applyAdjustment,
    generatePayroll,
    getPayrollHistory,
    updatePayrollStatus,
    getUnpaidSalariesSummary
};
