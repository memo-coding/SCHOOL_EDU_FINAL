const { Staff, User, StaffAttendance, StaffAdjustment, StaffPayroll, Setting } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');
const { PAGINATION, STAFF_STATUS } = require('../config/constants');
const mongoose = require('mongoose');

// @desc    Get all staff
// @route   GET /api/staff
// @access  Admin/Super Admin
const getStaffList = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
    const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
    const skip = (page - 1) * limit;

    const filter = { org_id: req.org_id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.department) filter.department = req.query.department;

    const staff = await Staff.find(filter)
        .populate('user_id', 'username email personal_info')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .lean();

    const total = await Staff.countDocuments(filter);

    res.status(200).json({
        success: true,
        data: {
            staff,
            pagination: {
                current_page: page,
                total_pages: Math.ceil(total / limit),
                total_records: total,
                per_page: limit
            }
        }
    });
});

// @desc    Get staff details (including history)
// @route   GET /api/staff/:id
// @access  Admin/Super Admin
const getStaffDetails = asyncHandler(async (req, res) => {
    const staffId = req.params.id;
    const staff = await Staff.findOne({ _id: staffId, org_id: req.org_id }).populate('user_id', '-password');

    if (!staff) {
        return res.status(404).json({ success: false, message: 'Staff not found' });
    }

    // Get recent attendance
    const attendance = await StaffAttendance.find({ staff_id: staffId, org_id: req.org_id })
        .sort({ date: -1 })
        .limit(30);

    // Get recent adjustments
    const adjustments = await StaffAdjustment.find({ staff_id: staffId, org_id: req.org_id })
        .sort({ date: -1 })
        .limit(10);

    // Get recent payrolls
    const payrolls = await StaffPayroll.find({ staff_id: staffId, org_id: req.org_id })
        .sort({ year: -1, month: -1 })
        .limit(12);

    res.status(200).json({
        success: true,
        data: {
            staff,
            history: {
                attendance,
                adjustments,
                payrolls
            }
        }
    });
});

// @desc    Register a user as staff
// @route   POST /api/staff
// @access  Admin/Super Admin
const createStaff = asyncHandler(async (req, res) => {
    const { user_id, job_title, department, basic_salary, allowances, employment_date, bank_info, contract_type } = req.body;

    const user = await User.findOne({ _id: user_id, org_id: req.org_id });
    if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
    }

    const existingStaff = await Staff.findOne({ user_id, org_id: req.org_id });
    if (existingStaff) {
        return res.status(400).json({ success: false, message: 'User is already registered as staff' });
    }

    const staff_code = await Staff.generateStaffCode();

    const staff = await Staff.create({
        user_id,
        org_id: req.org_id,
        staff_code,
        job_title,
        department,
        basic_salary,
        allowances,
        employment_date,
        bank_info,
        contract_type
    });

    res.status(201).json({
        success: true,
        data: staff
    });
});

// @desc    Update staff profile
// @route   PUT /api/staff/:id
// @access  Admin/Super Admin
const updateStaff = asyncHandler(async (req, res) => {
    const staffId = req.params.id;
    const updates = req.body;

    // Filter out restricted fields if any
    delete updates.staff_code;
    delete updates.user_id;

    const staff = await Staff.findOneAndUpdate({ _id: staffId, org_id: req.org_id }, updates, {
        new: true,
        runValidators: true
    });

    if (!staff) {
        return res.status(404).json({ success: false, message: 'Staff not found' });
    }

    res.status(200).json({
        success: true,
        data: staff
    });
});

// @desc    Delete staff member
// @route   DELETE /api/staff/:id
// @access  Admin/Super Admin
const deleteStaff = asyncHandler(async (req, res) => {
    const staffId = req.params.id;

    // Optional: Check if staff exists before delete, or just try delete
    const staff = await Staff.findOne({ _id: staffId, org_id: req.org_id });
    if (!staff) {
        return res.status(404).json({ success: false, message: 'Staff not found' });
    }

    // Optional: Prevent deletion if there are payrolls or attendance? 
    // Or just cascade delete? Or soft delete? 
    // For now, let's just delete the Staff record. 
    // Ideally, we should soft delete by setting status to 'terminated'.
    // But since this is a specific DELETE action, I will implement hard delete of the Staff record.
    // However, I will keep the user record.

    await Staff.findOneAndDelete({ _id: staffId, org_id: req.org_id });

    res.status(200).json({
        success: true,
        message: 'Staff deleted successfully'
    });
});

// @desc    Get HR Statistics
// @route   GET /api/staff/stats
// @access  Admin/Super Admin
const getStaffStats = asyncHandler(async (req, res) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);

    const statsPromises = [
        Staff.countDocuments({ status: 'active', org_id: req.org_id }),
        StaffAttendance.aggregate([
            { $match: { date: { $gte: today, $lt: tomorrow }, org_id: new mongoose.Types.ObjectId(req.org_id) } },
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]),
        Staff.aggregate([
            { $match: { status: 'active', org_id: new mongoose.Types.ObjectId(req.org_id) } },
            {
                $group: {
                    _id: null,
                    totalBaseSalary: { $sum: '$basic_salary' },
                    totalAllowances: { $sum: '$allowances' }
                }
            }
        ]),
        StaffAdjustment.aggregate([
            { $match: { date: { $gte: firstDayOfMonth }, status: 'applied', org_id: new mongoose.Types.ObjectId(req.org_id) } },
            {
                $group: {
                    _id: '$type',
                    total: { $sum: '$amount' }
                }
            }
        ]),
        StaffAttendance.aggregate([
            { $match: { date: { $gte: firstDayOfMonth }, status: 'absent', org_id: new mongoose.Types.ObjectId(req.org_id) } },
            {
                $lookup: {
                    from: 'staffs',
                    localField: 'staff_id',
                    foreignField: '_id',
                    as: 'staffDetails'
                }
            },
            { $unwind: '$staffDetails' },
            {
                $group: {
                    _id: null,
                    totalDeductions: {
                        $sum: { $divide: ['$staffDetails.basic_salary', 30] }
                    }
                }
            }
        ]),
        Staff.aggregate([
            { $match: { org_id: new mongoose.Types.ObjectId(req.org_id) } },
            { $group: { _id: '$department', value: { $sum: 1 } } },
            { $project: { name: '$_id', value: 1, _id: 0 } }
        ]),
        StaffAttendance.aggregate([
            { $match: { date: { $gte: sevenDaysAgo }, org_id: new mongoose.Types.ObjectId(req.org_id) } },
            {
                $group: {
                    _id: {
                        date: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                        status: '$status'
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.date': 1 } }
        ]),
        StaffPayroll.aggregate([
            { $match: { org_id: new mongoose.Types.ObjectId(req.org_id) } },
            {
                $group: {
                    _id: { year: '$year', month: '$month' },
                    total: { $sum: '$net_salary' }
                }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 6 }
        ]),
        Setting.findOne({ key: 'absent_deduction_multiplier' })
    ];

    const [
        activeStaffCount,
        todayAttendance,
        salaryAggregate,
        monthlyAdjustments,
        absentDeductionsData,
        deptDistribution,
        attendanceHistoryRaw,
        payrollHistoryRaw,
        multiplierSetting
    ] = await Promise.all(statsPromises);

    // Format attendance
    const attendance = {
        present: 0,
        absent: 0,
        late: 0,
        early_leave: 0
    };
    todayAttendance.forEach(stat => {
        if (attendance[stat._id] !== undefined) {
            attendance[stat._id] = stat.count;
        }
    });

    // Format salary
    const salaries = salaryAggregate[0] || { totalBaseSalary: 0, totalAllowances: 0 };
    const totalMonthlySalaries = salaries.totalBaseSalary + salaries.totalAllowances;

    let totalBonuses = 0;
    let totalPenalties = 0;
    monthlyAdjustments.forEach(adj => {
        if (adj._id === 'bonus') totalBonuses = adj.total;
        if (adj._id === 'penalty') totalPenalties = adj.total;
    });

    const multiplier = multiplierSetting && multiplierSetting.value ? parseFloat(multiplierSetting.value) : 1;
    const totalAbsentDeductions = (absentDeductionsData[0]?.totalDeductions || 0) * multiplier;
    const roundedAbsentDeductions = parseFloat(totalAbsentDeductions.toFixed(2));

    // Format Attendance History
    const attendanceHistoryMap = {};
    attendanceHistoryRaw.forEach(item => {
        const { date, status } = item._id;
        if (!attendanceHistoryMap[date]) {
            attendanceHistoryMap[date] = { label: date, present: 0, late: 0, absent: 0 };
        }
        if (status === 'present') attendanceHistoryMap[date].present = item.count;
        if (status === 'late') attendanceHistoryMap[date].late = item.count;
        if (status === 'absent') attendanceHistoryMap[date].absent = item.count;
    });
    const attendanceHistory = Object.values(attendanceHistoryMap);

    // Format Payroll History
    const payrollHistory = payrollHistoryRaw.map(item => ({
        label: `${item._id.year}-${item._id.month}`,
        total: item.total
    })).reverse();

    res.status(200).json({
        success: true,
        data: {
            activeStaff: activeStaffCount,
            todayAttendance: attendance,
            monthlyPayrollEstimate: totalMonthlySalaries,
            monthlyAdjustments: {
                bonuses: totalBonuses,
                penalties: totalPenalties,
                absentDeductions: roundedAbsentDeductions,
                net: totalBonuses - totalPenalties - roundedAbsentDeductions
            },
            charts: {
                departmentDistribution: deptDistribution,
                attendanceHistory,
                payrollHistory
            }
        }
    });
});

module.exports = {
    getStaffList,
    getStaffDetails,
    createStaff,
    updateStaff,
    deleteStaff,
    getStaffStats
};

