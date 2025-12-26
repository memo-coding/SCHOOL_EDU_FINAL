const { Student, Teacher, Class, User, Absence } = require('../models');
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

    // Fee Stats
    const fees = await Promise.all([
        Student.countDocuments({ fee_status: 'paid' }),
        Student.countDocuments({ fee_status: 'pending' }),
        Student.countDocuments({ fee_status: 'overdue' }),
        Student.countDocuments({ fee_status: 'partial' })
    ]);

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
            time: s.createdAt
        })),
        ...recentAbsences.map(a => ({
            type: 'absence_report',
            title: 'New Absence Reported',
            description: `Status: ${a.status}`,
            time: a.createdAt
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
                paid: fees[0],
                pending: fees[1],
                overdue: fees[2],
                partial: fees[3]
            },
            recentActivity: activities
        }
    });
});

const getAttendanceStats = asyncHandler(async (req, res) => {
    const monthsToShow = 6;
    const now = new Date();
    const stats = [];

    for (let i = monthsToShow - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const month = d.getMonth() + 1;
        const year = d.getFullYear();

        const startOfMonth = new Date(year, month - 1, 1);
        const endOfMonth = new Date(year, month, 0, 23, 59, 59);

        const count = await Absence.countDocuments({
            date: { $gte: startOfMonth, $lte: endOfMonth }
        });

        const monthNames = ["January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"];

        stats.push({
            month: monthNames[month - 1],
            absences: count
        });
    }

    res.status(200).json({
        success: true,
        data: stats
    });
});

module.exports = {
    getDashboardStats,
    getAttendanceStats
};
