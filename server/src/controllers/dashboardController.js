const { PAGINATION, ROLES } = require('../config/constants');
const { Student, Teacher, Class, User, Absence, Fee, ActivityLog, Shift, Notification, ClassSubject, Product, Attendance, Exam, Course, Material } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');
const { getCache, setCache } = require('../utils/cache');
const mongoose = require('mongoose');
const logger = require('../utils/logger');

const getDashboardStats = asyncHandler(async (req, res) => {
    const cacheKey = `dashboard_stats_${req.user.role}_${req.user.id}`;
    const cachedData = getCache(cacheKey);

    if (cachedData) {
        return res.status(200).json({
            success: true,
            data: cachedData,
            fromCache: true
        });
    }

    // Helper for schedule check to be used in Promise.all
    const checkScheduleUpdate = async (user) => {
        if (user.role === 'student' || user.role === 'teacher') {
            let lastUpdate = null;
            if (user.role === 'student') {
                const studentRecord = await Student.findOne({ user_id: user._id })
                    .select('class_id')
                    .populate({
                        path: 'class_id',
                        select: 'last_schedule_update'
                    })
                    .lean();
                lastUpdate = studentRecord?.class_id?.last_schedule_update;
            } else {
                const teacherRecord = await Teacher.findOne({ user_id: user._id }).select('_id').lean();
                if (teacherRecord) {
                    const latestClass = await ClassSubject.findOne({ 'teachers.teacher_id': teacherRecord._id })
                        .select('class_id')
                        .populate({
                            path: 'class_id',
                            select: 'last_schedule_update'
                        })
                        .sort({ 'createdAt': -1 }) // Heuristic: check most recently changed subject first
                        .lean();
                    lastUpdate = latestClass?.class_id?.last_schedule_update;
                }
            }
            if (lastUpdate) {
                const lastViewed = user.last_schedule_viewed ? new Date(user.last_schedule_viewed) : new Date(0);
                return new Date(lastUpdate) > lastViewed;
            }
        }
        return false;
    };

    const getUnreadCounts = async (req, user) => {
        if (user.role !== 'student' && user.role !== 'teacher') {
            return { unreadExams: 0, unreadCourses: 0, unreadMaterials: 0 };
        }

        const orgMatch = { org_id: req.org_id };
        let studentClassId = null;
        let teacherClassIds = [];
        let teacherSubjectIds = [];

        if (user.role === 'student') {
            const student = await Student.findOne({ user_id: user._id }).select('class_id').lean();
            studentClassId = student?.class_id;
        } else if (user.role === 'teacher') {
            const teacher = await Teacher.findOne({ user_id: user._id }).select('_id subjects').lean();
            if (teacher) {
                teacherSubjectIds = teacher.subjects || [];
                const classSubjects = await ClassSubject.find({ 'teachers.teacher_id': teacher._id }).select('class_id').lean();
                teacherClassIds = classSubjects.map(cs => cs.class_id);
            }
        }

        const lastExamsViewed = user.last_exams_viewed || new Date(0);
        const lastCoursesViewed = user.last_courses_viewed || new Date(0);
        const lastMaterialsViewed = user.last_materials_viewed || new Date(0);

        const examQuery = {
            ...orgMatch,
            createdAt: { $gt: lastExamsViewed }
        };
        if (user.role === 'student' && studentClassId) {
            examQuery.class_id = studentClassId;
        } else if (user.role === 'teacher') {
            examQuery.class_id = { $in: teacherClassIds };
        }

        const courseQuery = {
            ...orgMatch,
            createdAt: { $gt: lastCoursesViewed }
        };
        if (user.role === 'student' && studentClassId) {
            // Courses are often associated with class_subject which relates to class_id
            const classSubjects = await ClassSubject.find({ class_id: studentClassId }).select('_id');
            courseQuery.class_subject_id = { $in: classSubjects.map(cs => cs._id) };
        } else if (user.role === 'teacher') {
            courseQuery.teacher_id = user._id; // Or based on subjects
        }

        const materialQuery = {
            ...orgMatch,
            createdAt: { $gt: lastMaterialsViewed }
        };
        if (user.role === 'student' && studentClassId) {
            materialQuery.class_id = studentClassId;
        } else if (user.role === 'teacher') {
            materialQuery.class_id = { $in: teacherClassIds };
        }

        const [unreadExams, unreadCourses, unreadMaterials] = await Promise.all([
            Exam.countDocuments(examQuery),
            Course.countDocuments(courseQuery),
            Material.countDocuments(materialQuery)
        ]);

        return { unreadExams, unreadCourses, unreadMaterials };
    };



    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const wrap = (name, p) => {
        const s = Date.now();
        return p.then(res => {
            const d = Date.now() - s;
            if (d > 500) logger.warn(`[DashboardStats] ${name} took ${d}ms`);
            return res;
        }).catch(err => {
            logger.error(`[DashboardStats] ${name} failed: ${err.message}`);
            throw err;
        });
    };

    const orgMatch = req.user.role === ROLES.SYSTEM_OWNER ? {} : { org_id: req.org_id };

    // Role Restricted Match
    let roleClassMatch = { ...orgMatch };
    let roleStudentMatch = { ...orgMatch };

    if (req.user.role === ROLES.TEACHER) {
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (teacher) {
            const [classSubjects, ledClasses] = await Promise.all([
                ClassSubject.find({ 'teachers.teacher_id': teacher._id, org_id: req.org_id }).select('class_id'),
                Class.find({ head_teacher: teacher._id, org_id: req.org_id }).select('_id')
            ]);
            const teacherClassIds = [...new Set([
                ...classSubjects.map(cs => cs.class_id.toString()),
                ...ledClasses.map(c => c._id.toString())
            ])].map(id => new mongoose.Types.ObjectId(id));

            roleClassMatch._id = { $in: teacherClassIds };
            roleStudentMatch.class_id = { $in: teacherClassIds };
        } else {
            roleClassMatch._id = { $in: [] };
            roleStudentMatch.class_id = { $in: [] };
        }
    } else if (req.user.role === ROLES.STUDENT) {
        const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id }).select('class_id _id').lean();
        if (student) {
            roleClassMatch._id = student.class_id;
            roleStudentMatch._id = student._id;
            roleStudentMatch.class_id = student.class_id;
            req.studentRecordId = student._id;
        } else {
            roleClassMatch._id = null;
            roleStudentMatch._id = null;
        }
    }

    const statsPromises = [
        wrap('teachersCount', req.user.role === ROLES.STUDENT ? Promise.resolve(0) : Teacher.countDocuments(orgMatch)),
        wrap('classesCount', Class.countDocuments(roleClassMatch)),
        wrap('usersCount', req.user.role === ROLES.STUDENT ? Promise.resolve(0) : User.countDocuments(orgMatch)),
        wrap('studentStatsAgg', Student.aggregate([
            { $match: roleStudentMatch },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: [{ $eq: ['$academic_status', 'active'] }, 1, 0] } },
                    paid: { $sum: { $cond: [{ $eq: ['$fee_status', 'paid'] }, 1, 0] } },
                    pending: { $sum: { $cond: [{ $eq: ['$fee_status', 'pending'] }, 1, 0] } },
                    overdue: { $sum: { $cond: [{ $eq: ['$fee_status', 'overdue'] }, 1, 0] } },
                    partial: { $sum: { $cond: [{ $eq: ['$fee_status', 'partial'] }, 1, 0] } }
                }
            },
            {
                $project: {
                    total: { $ifNull: ["$total", 0] },
                    active: { $ifNull: ["$active", 0] },
                    paid: { $ifNull: ["$paid", 0] },
                    pending: { $ifNull: ["$pending", 0] },
                    overdue: { $ifNull: ["$overdue", 0] },
                    partial: { $ifNull: ["$partial", 0] }
                }
            }
        ]).then(res => res[0] || { total: 0, active: 0, paid: 0, pending: 0, overdue: 0, partial: 0 })),
        wrap('feesAgg', req.user.role === ROLES.TEACHER ? Promise.resolve([]) : Fee.aggregate([
            { $match: req.user.role === ROLES.STUDENT && req.studentRecordId ? { student_id: req.studentRecordId, org_id: req.org_id } : orgMatch },
            {
                $group: {
                    _id: '$status',
                    totalAmount: { $sum: '$amount' },
                    collectedAmount: { $sum: '$paid_amount' }
                }
            }
        ])),
        wrap('shiftsAgg', req.user.role === ROLES.TEACHER || req.user.role === ROLES.STUDENT ? Promise.resolve([]) : Shift.aggregate([
            {
                $match: {
                    createdAt: { $gte: thirtyDaysAgo }
                }
            },
            {
                $group: {
                    _id: null,
                    totalExpenses: { $sum: { $sum: "$expenses.amount" } }
                }
            }
        ])),
        wrap('classCapacityFind', (async () => {
            // Get all matching classes
            const classes = await Class.find(roleClassMatch)
                .select('class_name section capacity')
                .lean();
            if (classes.length === 0) return [];

            // Compute actual student counts from the Student collection
            const classIds = classes.map(c => c._id);
            const studentCounts = await Student.aggregate([
                { $match: { class_id: { $in: classIds }, academic_status: 'active' } },
                { $group: { _id: '$class_id', count: { $sum: 1 } } }
            ]);
            const countMap = new Map(studentCounts.map(sc => [sc._id.toString(), sc.count]));

            // Merge counts and sort by most populated
            return classes
                .map(cls => ({
                    ...cls,
                    current_students: countMap.get(cls._id.toString()) || 0
                }))
                .sort((a, b) => b.current_students - a.current_students)
                .slice(0, 5);
        })()),
        wrap('recentStudentsFind', req.user.role === ROLES.STUDENT ? Promise.resolve([]) : Student.find(roleStudentMatch)
            .sort({ createdAt: -1 })
            .limit(3)
            .populate('user_id', 'personal_info.first_name personal_info.last_name')
            .select('student_code createdAt user_id')
            .lean()),
        wrap('recentAbsencesFind', Absence.aggregate([
            { $match: roleStudentMatch },
            { $sort: { createdAt: -1 } },
            { $limit: 3 },
            {
                $lookup: {
                    from: 'students',
                    localField: 'student_id',
                    foreignField: '_id',
                    as: 'student_id'
                }
            },
            { $unwind: '$student_id' },
            {
                $lookup: {
                    from: 'users',
                    localField: 'student_id.user_id',
                    foreignField: '_id',
                    as: 'student_id.user_id'
                }
            },
            { $unwind: '$student_id.user_id' },
            {
                $project: {
                    date: 1,
                    status: 1,
                    createdAt: 1,
                    'student_id.student_code': 1,
                    'student_id.user_id.personal_info': 1
                }
            }
        ])),
        wrap('notificationsCount', Notification.countDocuments({
            ...orgMatch,
            $or: [
                { recipient: req.user.id, is_read: false, createdAt: { $gte: thirtyDaysAgo } },
                { recipient: null, read_by: { $ne: req.user.id }, createdAt: { $gte: thirtyDaysAgo } }
            ]
        })),
        wrap('productsCount', req.user.role === ROLES.STUDENT ? Promise.resolve(0) : Product.countDocuments(orgMatch)),
        wrap('attendanceToday', Attendance.countDocuments({
            ...orgMatch,
            ...(req.user.role === ROLES.TEACHER ? { student_id: { $in: roleStudentMatch.class_id ? (await Student.find({ class_id: roleStudentMatch.class_id }).select('_id')).map(s => s._id) : [] } } : {}),
            ...(req.user.role === ROLES.STUDENT && req.studentRecordId ? { student_id: req.studentRecordId } : {}),
            createdAt: { $gte: new Date().setHours(0, 0, 0, 0) }
        })),
        wrap('recentLogsFind', req.user.role === ROLES.TEACHER ? Promise.resolve([]) : (req.user.role === ROLES.STUDENT ?
            ActivityLog.find({ actor: req.user._id, createdAt: { $gte: thirtyDaysAgo } })
                .sort({ createdAt: -1 })
                .limit(5)
                .populate('actor', 'username personal_info.first_name personal_info.last_name')
                .select('action model target actor createdAt')
                .lean() :
            ActivityLog.find({ ...orgMatch, createdAt: { $gte: thirtyDaysAgo } })
                .sort({ createdAt: -1 })
                .limit(5)
                .populate('actor', 'username personal_info.first_name personal_info.last_name')
                .select('action model target actor createdAt')
                .lean())),
        wrap('scheduleCheck', checkScheduleUpdate(req.user)),
        wrap('unreadOtherCounts', getUnreadCounts(req, req.user))
    ];

    const start = Date.now();
    const results = await Promise.all(statsPromises);
    const duration = Date.now() - start;

    if (duration > 1000) {
        logger.warn(`[DashboardStats] Slow request detected: ${duration}ms for user ${req.user.id} (${req.user.role})`);
    } else {
        logger.debug(`[DashboardStats] Request completed in ${duration}ms`);
    }

    const [
        totalTeachers,
        totalClasses,
        totalUsers,
        studentStats,
        financialStatsRaw,
        shiftExpensesRaw,
        classCapacity,
        recentStudents,
        recentAbsences,
        unreadNotificationsCount,
        totalProducts,
        todayAttendanceCount,
        recentLogs,
        hasScheduleUpdate,
        unreadOtherCounts
    ] = results;

    const { total: totalStudents, active: activeStudents, paid: paidCount, pending: pendingCount, overdue: overdueCount, partial: partialCount } = studentStats;


    const totalExpenses = (shiftExpensesRaw && shiftExpensesRaw.length > 0) ? shiftExpensesRaw[0].totalExpenses : 0;

    const financialHealth = {
        paid: 0,
        pending: 0,
        overdue: 0,
        partial: 0,
        totalExpected: 0,
        totalCollected: 0,
        totalExpenses: totalExpenses
    };

    financialStatsRaw.forEach(stat => {
        if (financialHealth[stat._id] !== undefined) {
            financialHealth[stat._id] = stat.totalAmount;
        }
        financialHealth.totalExpected += stat.totalAmount;
        financialHealth.totalCollected += stat.collectedAmount;
    });

    const activities = (recentLogs || []).map(log => {
        let title = '';
        let description = '';

        const actorName = log.actor?.personal_info ?
            `${log.actor.personal_info.first_name} ${log.actor.personal_info.last_name}` :
            (log.actor?.username || 'System');

        switch (log.action) {
            case 'CREATE':
            case 'ENROLL':
                title = `New ${log.model}`;
                description = `${actorName} added ${log.target}`;
                break;
            case 'UPDATE':
                title = `${log.model} Updated`;
                description = `${actorName} updated ${log.target}`;
                break;
            case 'DELETE':
                title = `${log.model} Deleted`;
                description = `${actorName} deleted ${log.target}`;
                break;
            case 'CREATE_PRODUCT':
                title = `New Product`;
                description = `${actorName} created ${log.target}`;
                break;
            case 'RECORD_EXPENSE':
                title = `Expense Recorded`;
                description = `${actorName} recorded ${log.target} expense`;
                break;
            case 'RECORD_PAYMENT':
                title = `Payment Received`;
                description = `${actorName} received payment for ${log.target}`;
                break;
            case 'LOGIN':
                title = `Login`;
                description = `${actorName} logged in`;
                break;
            case 'LOGOUT':
                title = `Logout`;
                description = `${actorName} logged out`;
                break;
            default:
                title = `${log.action} ${log.model}`;
                description = `${actorName} - ${log.target}`;
        }

        return {
            id: log._id,
            type: log.action.toLowerCase(),
            title,
            description,
            time: log.createdAt,
            data: log.details || {}
        };
    });

    const responseData = {
        students: { total: totalStudents, active: activeStudents },
        teachers: { total: totalTeachers },
        classes: { total: totalClasses },
        users: { total: totalUsers },
        fees: {
            paid: paidCount,
            pending: pendingCount,
            overdue: overdueCount,
            partial: partialCount
        },
        financialHealth,
        classCapacity,
        recentActivity: activities,
        hasScheduleUpdate,
        unreadNotificationsCount,
        unreadExamsCount: unreadOtherCounts.unreadExams,
        unreadCoursesCount: unreadOtherCounts.unreadCourses,
        unreadMaterialsCount: unreadOtherCounts.unreadMaterials,
        products: { total: totalProducts },
        attendance: { todayCount: todayAttendanceCount }
    };

    // Cache for 120 seconds to reduce server load
    setCache(cacheKey, responseData, 120);

    res.status(200).json({
        success: true,
        data: responseData
    });
});

const getAttendanceStats = asyncHandler(async (req, res, next) => {
    const { range = 'monthly' } = req.query;
    const now = new Date();
    let stats = [];

    const orgMatch = req.user.role === ROLES.SYSTEM_OWNER ? {} : { org_id: req.org_id };

    // Teacher Restricted Match
    let attendanceMatch = { ...orgMatch };
    if (req.user.role === ROLES.TEACHER) {
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (teacher) {
            const [classSubjects, ledClasses, subjectClasses] = await Promise.all([
                ClassSubject.find({ 'teachers.teacher_id': teacher._id, org_id: req.org_id }).select('_id class_id'),
                Class.find({ head_teacher: teacher._id, org_id: req.org_id }).select('_id'),
                ClassSubject.find({ subject_id: { $in: teacher.subjects || [] }, org_id: req.org_id }).select('_id class_id')
            ]);

            const teacherClassSubjectIds = [...new Set([
                ...classSubjects.map(cs => cs._id.toString()),
                ...subjectClasses.map(cs => cs._id.toString())
            ])].map(id => new mongoose.Types.ObjectId(id));

            const teacherClassIds = [...new Set([
                ...classSubjects.map(cs => cs.class_id.toString()),
                ...ledClasses.map(c => c._id.toString()),
                ...subjectClasses.map(cs => cs.class_id.toString())
            ])];

            const studentsInAuthorizedClasses = await Student.find({ class_id: { $in: teacherClassIds }, org_id: req.org_id }).select('_id');
            const studentIds = studentsInAuthorizedClasses.map(s => s._id);

            attendanceMatch.$or = [
                { class_subject_id: { $in: teacherClassSubjectIds } },
                { student_id: { $in: studentIds } }
            ];
        } else {
            attendanceMatch._id = { $in: [] };
        }
    }

    if (range === 'daily') {
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(now.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0);
        const aggregation = await Absence.aggregate([
            {
                $match: {
                    ...attendanceMatch,
                    date: { $gte: sevenDaysAgo }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                    count: { $sum: 1 }
                }
            }
        ]);

        const statsMap = new Map(aggregation.map(a => [a._id, a.count]));
        for (let i = 6; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(now.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            stats.push({
                label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
                absences: statsMap.get(dateStr) || 0,
                date: dateStr
            });
        }
    } else if (range === 'weekly') {
        const fourWeeksAgo = new Date(now);
        fourWeeksAgo.setDate(now.getDate() - 27);
        fourWeeksAgo.setHours(0, 0, 0, 0);

        // Define the 4-week boundaries
        const weeks = [];
        for (let i = 3; i >= 0; i--) {
            const periodEnd = new Date(now);
            periodEnd.setDate(now.getDate() - (i * 7));
            periodEnd.setHours(23, 59, 59, 999);

            const periodStart = new Date(periodEnd);
            periodStart.setDate(periodEnd.getDate() - 6);
            periodStart.setHours(0, 0, 0, 0);

            weeks.push({ start: periodStart, end: periodEnd });
        }

        const aggregation = await Absence.aggregate([
            {
                $match: {
                    ...attendanceMatch,
                    date: { $gte: weeks[0].start }
                }
            },
            {
                $facet: {
                    week0: [{ $match: { date: { $gte: weeks[0].start, $lte: weeks[0].end } } }, { $count: "count" }],
                    week1: [{ $match: { date: { $gte: weeks[1].start, $lte: weeks[1].end } } }, { $count: "count" }],
                    week2: [{ $match: { date: { $gte: weeks[2].start, $lte: weeks[2].end } } }, { $count: "count" }],
                    week3: [{ $match: { date: { $gte: weeks[3].start, $lte: weeks[3].end } } }, { $count: "count" }]
                }
            }
        ]);

        const facetResults = aggregation[0];
        stats = weeks.map((w, i) => {
            const count = facetResults[`week${i}`]?.[0]?.count || 0;
            const label = `${w.start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${w.end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
            return {
                label: i === 3 ? "This Week" : `Last ${4 - i} Weeks`,
                absences: count,
                period: label
            };
        });
    } else if (range === 'monthly') {
        const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);

        const aggregation = await Absence.aggregate([
            {
                $match: {
                    ...attendanceMatch,
                    date: { $gte: twelveMonthsAgo }
                }
            },
            {
                $group: {
                    _id: {
                        month: { $month: "$date" },
                        year: { $year: "$date" }
                    },
                    count: { $sum: 1 }
                }
            }
        ]);

        const statsMap = new Map(aggregation.map(a => [`${a._id.year}-${a._id.month}`, a.count]));

        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const month = d.getMonth() + 1;
            const year = d.getFullYear();
            stats.push({
                label: d.toLocaleString('en-US', { month: 'short' }),
                absences: statsMap.get(`${year}-${month}`) || 0,
                month,
                year
            });
        }
    } else if (range === 'yearly') {
        const fiveYearsAgo = new Date(now.getFullYear() - 4, 0, 1);

        const aggregation = await Absence.aggregate([
            {
                $match: {
                    ...attendanceMatch,
                    date: { $gte: fiveYearsAgo }
                }
            },
            {
                $group: {
                    _id: { $year: "$date" },
                    count: { $sum: 1 }
                }
            }
        ]);

        const statsMap = new Map(aggregation.map(a => [a._id, a.count]));
        const currentYear = now.getFullYear();
        for (let i = 4; i >= 0; i--) {
            const year = currentYear - i;
            stats.push({
                label: year.toString(),
                absences: statsMap.get(year) || 0,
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
    const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
    const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
    const skip = (page - 1) * limit;
    const { type, search, startDate, endDate, model, target, actor } = req.query;

    logger.debug(`[getSystemActivities] Filters:`, { type, search, startDate, endDate, model });

    const orgMatch = req.user.role === 'system_owner' ? {} : { org_id: req.org_id };
    const filter = { ...orgMatch };

    // For students and teachers, only show their own activities
    if (req.user.role === ROLES.STUDENT || req.user.role === ROLES.TEACHER) {
        filter.actor = req.user._id;
    }

    // Date Filtering
    if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            filter.createdAt.$lte = end;
        }
    }

    // Action Type Filtering (CREATE, UPDATE, DELETE)
    if (type) {
        filter.action = type.toUpperCase();
    }

    // Target Model Filtering (User, Class, Student)
    if (model) {
        filter.model = model;
    }

    // Target filter (searches target field only)
    if (target) {
        filter.target = { $regex: target, $options: 'i' };
    }

    // Actor filter (resolves user IDs by name)
    if (actor && req.user.role !== ROLES.STUDENT && req.user.role !== ROLES.TEACHER) {
        const matchingUsers = await User.find({
            $or: [
                { 'personal_info.first_name': { $regex: actor, $options: 'i' } },
                { 'personal_info.last_name': { $regex: actor, $options: 'i' } }
            ],
            ...(req.user.role !== ROLES.SYSTEM_OWNER ? { org_id: req.org_id } : {})
        }).select('_id');
        if (matchingUsers.length > 0) {
            filter.actor = { $in: matchingUsers.map(u => u._id) };
        }
    }

    // Search (Actor name, Target name, Details) - combined fallback
    if (search) {
        // We might need to first resolve actors if searching by actor name
        // But ActivityLog stores references. 
        // For simplicity and performance, we'll search on what's denormalized or easily accessible.
        // We stored target, so we can search that.
        filter.$or = [
            { target: { $regex: search, $options: 'i' } },
            // Can't easily search actor name without lookup, unless we denormalize actor name too.
            // But we can check if the search string is a valid ID? No.
        ];

        // Advanced: Try finding users matching name and add their IDs to filter
        const users = await User.find({
            $or: [
                { 'personal_info.first_name': { $regex: search, $options: 'i' } },
                { 'personal_info.last_name': { $regex: search, $options: 'i' } }
            ],
            ...(req.user.role !== ROLES.SYSTEM_OWNER ? { org_id: req.org_id } : {})
        }).select('_id');

        if (users.length > 0) {
            filter.$or.push({ actor: { $in: users.map(u => u._id) } });
        }
    }

    const logs = await ActivityLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('actor', 'username personal_info role')
        .lean();

    const total = await ActivityLog.countDocuments(filter);

    // Resolve employee_ids to usernames for details display
    const employeeIds = [...new Set(logs.map(log => log.details?.employee_id).filter(id => id))];
    let userMap = {};
    if (employeeIds.length > 0) {
        const users = await User.find({ _id: { $in: employeeIds } }).select('username');
        users.forEach(u => userMap[u._id.toString()] = u.username);
    }

    const activities = logs.map(log => {
        const details = { ...log.details };
        if (details.employee_id && userMap[details.employee_id.toString()]) {
            details.employee_name = userMap[details.employee_id.toString()];
        }

        return {
            id: log._id,
            type: log.action.toLowerCase(),
            action: log.action, // e.g. CREATE
            target: log.target || log.model,
            actor: log.actor ?
                (log.actor.personal_info ? `${log.actor.personal_info.first_name} ${log.actor.personal_info.last_name}` : log.actor.username) :
                'System',
            date: log.createdAt,
            details,
            model: log.model
        };
    });

    res.status(200).json({
        success: true,
        data: {
            activities,
            pagination: {
                current_page: page,
                total_pages: Math.ceil(total / limit),
                total_records: total,
                per_page: limit
            }
        }
    });
});

module.exports = {
    getDashboardStats,
    getAttendanceStats,
    getSystemActivities
};
