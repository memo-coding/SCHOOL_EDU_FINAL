const { Attendance, Student, Class, Fee, ClassSubject } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');
const { ROLES } = require('../config/constants');

/**
 * @desc    Record attendance for a student and trigger per-session billing if applicable
 * @route   POST /api/attendance
 * @access  Admin/Teacher
 */
const recordAttendance = asyncHandler(async (req, res) => {
    const { student_id, class_id, class_subject_id, date, status, notes } = req.body;

    const [student, classDoc] = await Promise.all([
        Student.findOne({ _id: student_id, org_id: req.org_id }),
        Class.findOne({ _id: class_id, org_id: req.org_id })
    ]);

    if (!student || !classDoc) {
        return res.status(404).json({
            success: false,
            message: 'Student or Class not found'
        });
    }

    // Teacher Authorization Check
    if (req.user.role === ROLES.TEACHER) {
        const { Teacher } = require('../models');
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });

        if (!teacher) {
            return res.status(403).json({
                success: false,
                message: 'Teacher profile not found'
            });
        }

        const [isHeadTeacher, isSubjectTeacher] = await Promise.all([
            Class.exists({ _id: class_id, head_teacher: teacher._id, org_id: req.org_id }),
            ClassSubject.exists({
                _id: class_subject_id,
                $or: [
                    { 'teachers.teacher_id': teacher._id },
                    { subject_id: { $in: teacher.subjects || [] } }
                ],
                org_id: req.org_id
            })
        ]);

        if (!isHeadTeacher && !isSubjectTeacher) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to record attendance for this class/subject'
            });
        }
    }

    // Create attendance record
    const attendance = new Attendance({
        student_id,
        org_id: req.org_id,
        class_id,
        class_subject_id,
        date: date || new Date(),
        status: status || 'present',
        recorded_by: req.user._id,
        notes
    });

    // Pay-As-You-Go Billing Logic:
    // If student is Present and payment_method is 'per_session'
    if (attendance.status === 'present' && student.payment_method === 'per_session') {
        const sessionFee = classDoc.session_fee || 0;

        if (sessionFee > 0) {
            const currentMonth = new Date().toLocaleString('default', { month: 'long' });
            const currentYear = new Date().getFullYear();

            const fee = await Fee.create({
                student_id: student._id,
                org_id: req.org_id,
                academic_year: classDoc.academic_year || '2023-2024',
                term: 'current',
                fee_type: 'tuition',
                amount: sessionFee,
                due_date: new Date(), // Due immediately for per-session
                description: `Per Session Fee - ${date || 'Today'} (${currentMonth} ${currentYear})`,
                created_by: req.user._id
            });

            attendance.linked_fee_id = fee._id;

            // Update student status to pending if they were paid
            if (student.fee_status === 'paid') {
                student.fee_status = 'pending';
                await student.save();
            }
        }
    }

    await attendance.save();

    res.status(201).json({
        success: true,
        message: 'Attendance recorded successfully',
        data: attendance
    });
});

/**
 * @desc    Get attendance logs
 * @route   GET /api/attendance
 */
const getAttendanceLogs = asyncHandler(async (req, res) => {
    const { student_id, class_id, startDate, endDate } = req.query;
    const filter = { org_id: req.org_id };

    if (req.user.role === ROLES.TEACHER) {
        const { Teacher } = require('../models');
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });

        if (!teacher) {
            return res.status(200).json({ success: true, data: [] });
        }

        const [classSubjects, ledClasses, subjectClasses] = await Promise.all([
            ClassSubject.find({ 'teachers.teacher_id': teacher._id, org_id: req.org_id }).select('class_id'),
            Class.find({ head_teacher: teacher._id, org_id: req.org_id }).select('_id'),
            ClassSubject.find({ subject_id: { $in: teacher.subjects || [] }, org_id: req.org_id }).select('class_id')
        ]);

        const teacherClassIds = [...new Set([
            ...classSubjects.map(cs => cs.class_id.toString()),
            ...ledClasses.map(c => c._id.toString()),
            ...subjectClasses.map(cs => cs.class_id.toString())
        ])];

        if (class_id) {
            if (!teacherClassIds.includes(class_id)) {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to view logs for this class'
                });
            }
            filter.class_id = class_id;
        } else if (student_id) {
            const targetStudent = await Student.findOne({ _id: student_id, org_id: req.org_id }).select('class_id');
            if (!targetStudent || !teacherClassIds.includes(targetStudent.class_id?.toString())) {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to view logs for this student'
                });
            }
            filter.student_id = student_id;
        } else {
            filter.class_id = { $in: teacherClassIds };
        }
    } else {
        if (student_id) filter.student_id = student_id;
        if (class_id) filter.class_id = class_id;
    }
    if (startDate || endDate) {
        filter.date = {};
        if (startDate) filter.date.$gte = new Date(startDate);
        if (endDate) filter.date.$lte = new Date(endDate);
    }

    const logs = await Attendance.find(filter)
        .populate('student_id', 'student_code')
        .populate('class_id', 'class_name')
        .populate('recorded_by', 'personal_info')
        .sort({ date: -1 });

    res.status(200).json({
        success: true,
        data: logs
    });
});

module.exports = {
    recordAttendance,
    getAttendanceLogs
};
