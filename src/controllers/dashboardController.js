const { Student, Teacher, Class, User, Absence, Fee } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');

const getDashboardStats = asyncHandler(async (req, res) => {
    const [
        totalStudents,
        totalTeachers,
        totalClasses,
        totalUsers
    ] = await Promise.all([
        Student.countDocuments(),
        Teacher.countDocuments(),
        Class.countDocuments(),
        User.countDocuments()
    ]);

    const activeStudents = await Student.countDocuments({ academic_status: 'active' });

    // Fee Stats (Counts for cards)
    const feeCounts = await Promise.all([
        Student.countDocuments({ fee_status: 'paid' }),
        Student.countDocuments({ fee_status: 'pending' }),
        Student.countDocuments({ fee_status: 'overdue' }),
        Student.countDocuments({ fee_status: 'partial' })
    ]);

    // Financial Health (Amounts for chart)
    const financialStatsRaw = await Fee.aggregate([
        {
            $group: {
                _id: '$status', // 'paid', 'pending', etc.
                totalAmount: { $sum: '$amount' },
                collectedAmount: { $sum: '$paid_amount' }
            }
        }
    ]);

    const financialHealth = {
        paid: 0,
        pending: 0,
        overdue: 0,
        partial: 0,
        totalExpected: 0,
        totalCollected: 0
    };

    financialStatsRaw.forEach(stat => {
        if (financialHealth[stat._id] !== undefined) {
            financialHealth[stat._id] = stat.totalAmount;
        }
        financialHealth.totalExpected += stat.totalAmount;
        financialHealth.totalCollected += stat.collectedAmount;
    });

    // Class Capacity (Top 5 populated classes)
    const classCapacity = await Class.find()
        .select('class_name section capacity current_students')
        .sort({ current_students: -1 })
        .limit(5)
        .lean();

    // Recent Activity
    const recentStudents = await Student.find()
        .sort({ createdAt: -1 })
        .limit(3)
        .populate('user_id', 'personal_info.first_name personal_info.last_name')
        .select('student_code createdAt');

    const recentAbsences = await Absence.find()
        .sort({ createdAt: -1 })
        .limit(3)
        .populate({
            path: 'student_id',
            populate: { path: 'user_id', select: 'personal_info.first_name personal_info.last_name' }
        })
        .select('date status createdAt');

    // Combine and sort activities
    const activities = [
        ...recentStudents.map(s => ({
            type: 'new_student',
            title: 'New Student Enrolled',
            description: `${s.user_id?.personal_info?.first_name} ${s.user_id?.personal_info?.last_name} joined`,
            time: s.createdAt,
            id: s._id,
            data: { studentId: s._id }
        })),
        ...recentAbsences.map(a => ({
            type: 'absence_report',
            title: 'New Absence Reported',
            description: `Status: ${a.status}`,
            time: a.createdAt,
            id: a._id,
            data: {
                absenceId: a._id,
                studentId: a.student_id?._id
            }
        }))
    ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 5);

    res.status(200).json({
        success: true,
        data: {
            students: {
                total: totalStudents,
                active: activeStudents
            },
            teachers: {
                total: totalTeachers
            },
            classes: {
                total: totalClasses
            },
            users: {
                total: totalUsers
            },
            fees: {
                // Keep the old count structure if needed by existing components? 
                // The previous code returned an object with keys paid, pending, overdue, partial. 
                // We should name it specifically or keep it as is. 
                // The existing 'FeeStatsCard' likely uses stats.fees.
                // Let's check what 'fees' was. It was counts.
                // We'll keep 'fees' as counts and add 'financialHealth' for the new chart.
                paid: feeCounts[0],
                pending: feeCounts[1],
                overdue: feeCounts[2],
                partial: feeCounts[3]
            },
            financialHealth: financialHealth,
            classCapacity: classCapacity,
            recentActivity: activities
        }
    });
});

const getAttendanceStats = asyncHandler(async (req, res, next) => {
    const { range = 'monthly' } = req.query;
    const stats = [];
    const now = new Date();

    if (range === 'daily') {
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(now.getDate() - i);
            d.setHours(0, 0, 0, 0);
            const nextDay = new Date(d);
            nextDay.setDate(d.getDate() + 1);
            const count = await Absence.countDocuments({
                date: { $gte: d, $lt: nextDay },
                status: 'approved'
            });
            stats.push({
                label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
                absences: count,
                date: d.toISOString().split('T')[0]
            });
        }
    } else if (range === 'weekly') {
        for (let i = 3; i >= 0; i--) {
            const end = new Date(now);
            end.setDate(now.getDate() - (i * 7));
            end.setHours(23, 59, 59, 999);

            const start = new Date(end);
            start.setDate(end.getDate() - 6);
            start.setHours(0, 0, 0, 0);

            const count = await Absence.countDocuments({
                date: { $gte: start, $lte: end },
                status: 'approved'
            });

            const label = `Week of ${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
            stats.push({
                label: label,
                absences: count,
                start: start.toISOString().split('T')[0],
                end: end.toISOString().split('T')[0]
            });
        }
    } else if (range === 'yearly') {
        const currentYear = now.getFullYear();
        for (let i = 4; i >= 0; i--) {
            const year = currentYear - i;
            const startOfYear = new Date(year, 0, 1);
            const endOfYear = new Date(year, 11, 31, 23, 59, 59);
            const count = await Absence.countDocuments({
                date: { $gte: startOfYear, $lte: endOfYear },
                status: 'approved'
            });
            stats.push({
                label: year.toString(),
                absences: count,
                year
            });
        }
    } else {
        // Default to monthly
        const monthsToShow = 12;
        for (let i = monthsToShow - 1; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const month = d.getMonth() + 1;
            const year = d.getFullYear();
            const startOfMonth = new Date(year, month - 1, 1);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59);
            const count = await Absence.countDocuments({
                date: { $gte: startOfMonth, $lte: endOfMonth },
                status: 'approved'
            });
            stats.push({
                label: d.toLocaleString('en-US', { month: 'short' }),
                absences: count,
                month,
                year
            });
        }
    }

    res.status(200).json({
        success: true,
        data: stats
    });
});

const getSystemActivities = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const { type, search, startDate, endDate } = req.query;

    console.log(`[getSystemActivities] Filters:`, { type, search, startDate, endDate, page, limit });

    const queryFilter = {};
    if (startDate || endDate) {
        queryFilter.createdAt = {};
        if (startDate && startDate.trim()) {
            const start = new Date(startDate);
            if (!isNaN(start.getTime())) {
                queryFilter.createdAt.$gte = start;
            }
        }
        if (endDate && endDate.trim()) {
            const end = new Date(endDate);
            if (!isNaN(end.getTime())) {
                end.setHours(23, 59, 59, 999);
                queryFilter.createdAt.$lte = end;
            }
        }
        if (Object.keys(queryFilter.createdAt).length === 0) {
            delete queryFilter.createdAt;
        }
    }

    let userIds = [];
    let studentIdsFromSearch = [];
    if (search && search.trim()) {
        const searchRegex = { $regex: search.trim(), $options: 'i' };
        // Find users matching search
        const users = await User.find({
            $or: [
                { 'personal_info.first_name': searchRegex },
                { 'personal_info.last_name': searchRegex },
                { 'username': searchRegex },
                { 'email': searchRegex }
            ]
        }).select('_id');
        userIds = users.map(u => u._id);

        // Find students matching search (by user or code)
        const students = await Student.find({
            $or: [
                { user_id: { $in: userIds } },
                { student_code: searchRegex }
            ]
        }).select('_id');
        studentIdsFromSearch = students.map(s => s._id);

        console.log(`[getSystemActivities] Search yielded ${userIds.length} users and ${studentIdsFromSearch.length} students.`);
    }

    // Increased fetch limit to ensure we have enough candidates to sort and paginate correctly.
    const fetchLimit = Math.max(skip + limit + 100, 200);

    let studentsPromise = Promise.resolve([]);
    if (!type || type === 'new_student') {
        const studentQuery = { ...queryFilter };
        if (search && search.trim()) {
            studentQuery._id = { $in: studentIdsFromSearch };
        }
        studentsPromise = Student.find(studentQuery)
            .sort({ createdAt: -1 })
            .limit(fetchLimit)
            .populate('user_id', 'personal_info.first_name personal_info.last_name username')
            .select('student_code createdAt user_id')
            .lean();
    }

    let absencesPromise = Promise.resolve([]);
    if (!type || type === 'absence_report') {
        const absenceQuery = { ...queryFilter };
        if (search && search.trim()) {
            absenceQuery.$or = [
                { reported_by: { $in: userIds } },
                { student_id: { $in: studentIdsFromSearch } },
                { status: { $regex: search.trim(), $options: 'i' } },
                { reason: { $regex: search.trim(), $options: 'i' } }
            ];
        }
        absencesPromise = Absence.find(absenceQuery)
            .sort({ createdAt: -1 })
            .limit(fetchLimit)
            .populate('reported_by', 'personal_info.first_name personal_info.last_name username')
            .populate({
                path: 'student_id',
                populate: { path: 'user_id', select: 'personal_info.first_name personal_info.last_name' }
            })
            .select('date status reason createdAt reported_by student_id')
            .lean();
    }

    const [recentStudents, recentAbsences] = await Promise.all([studentsPromise, absencesPromise]);

    console.log(`[getSystemActivities] Fetched ${recentStudents.length} students and ${recentAbsences.length} absences.`);

    const activities = [
        ...recentStudents.map(s => ({
            id: s._id,
            type: 'new_student',
            action: 'Enrolled',
            target: `${s.user_id?.personal_info?.first_name || ''} ${s.user_id?.personal_info?.last_name || ''}`.trim() || 'Unknown',
            actor: 'System',
            date: s.createdAt,
            details: `Code: ${s.student_code}`
        })),
        ...recentAbsences.map(a => ({
            id: a._id,
            type: 'absence_report',
            action: 'Reported Absence',
            target: `${a.student_id?.user_id?.personal_info?.first_name || ''} ${a.student_id?.user_id?.personal_info?.last_name || ''}`.trim() || 'Unknown',
            actor: a.reported_by ? `${a.reported_by?.personal_info?.first_name || ''} ${a.reported_by?.personal_info?.last_name || ''}`.trim() || a.reported_by.username : 'Unknown',
            date: a.createdAt,
            details: `Reason: ${a.reason}, Status: ${a.status}`
        }))
    ];

    // global Sort
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Pagination slice
    const paginatedActivities = activities.slice(skip, skip + limit);

    console.log(`[getSystemActivities] Returning ${paginatedActivities.length} activities.`);

    res.status(200).json({
        success: true,
        data: {
            activities: paginatedActivities,
            page,
            limit
        }
    });
});

module.exports = {
    getDashboardStats,
    getAttendanceStats,
    getSystemActivities
};
