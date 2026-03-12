const mongoose = require('mongoose');
const { Student, Teacher, Class, User, Absence, ClassSubject } = require('./models');
require('dotenv').config();

async function debugTeacherStats() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const teacherId = new mongoose.Types.ObjectId("699ad56489e548abb04e6f97");
        const orgId = new mongoose.Types.ObjectId("699ad56189e548abb04e6f8d");
        const userId = new mongoose.Types.ObjectId("699ad56389e548abb04e6f93");

        const teacher = await Teacher.findById(teacherId);
        console.log('Teacher subjects:', teacher.subjects);

        const [classSubjects, ledClasses, subjectClasses] = await Promise.all([
            ClassSubject.find({ 'teachers.teacher_id': teacherId, org_id: orgId }).select('_id class_id'),
            Class.find({ head_teacher: teacherId, org_id: orgId }).select('_id'),
            ClassSubject.find({ subject_id: { $in: teacher.subjects || [] }, org_id: orgId }).select('_id class_id')
        ]);

        console.log('classSubjects count:', classSubjects.length);
        console.log('ledClasses count:', ledClasses.length);
        console.log('subjectClasses count:', subjectClasses.length);

        const teacherClassSubjectIds = [...new Set([
            ...classSubjects.map(cs => cs._id.toString()),
            ...subjectClasses.map(cs => cs._id.toString())
        ])].map(id => new mongoose.Types.ObjectId(id));

        const teacherClassIds = [...new Set([
            ...classSubjects.map(cs => cs.class_id.toString()),
            ...ledClasses.map(c => c._id.toString()),
            ...subjectClasses.map(cs => cs.class_id.toString())
        ])];

        console.log('teacherClassSubjectIds count:', teacherClassSubjectIds.length);
        console.log('teacherClassIds count:', teacherClassIds.length);

        const studentsInAuthorizedClasses = await Student.find({ class_id: { $in: teacherClassIds }, org_id: orgId }).select('_id');
        const studentIds = studentsInAuthorizedClasses.map(s => s._id);
        console.log('studentIds count:', studentIds.length);

        let attendanceMatch = { org_id: orgId };
        attendanceMatch.$or = [
            { class_subject_id: { $in: teacherClassSubjectIds } },
            { student_id: { $in: studentIds } }
        ];

        const now = new Date();
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(now.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0);

        console.log('Query Match:', JSON.stringify({
            ...attendanceMatch,
            date: { $gte: sevenDaysAgo }
        }, null, 2));

        const aggregation = await Absence.aggregate([
            {
                $match: {
                    ...attendanceMatch,
                    date: { $gte: sevenDaysAgo }
                }
            },
            {
                $group: {
                    _id: null,
                    count: { $sum: 1 }
                }
            }
        ]);

        console.log('Aggregation result (total count last 7 days):', aggregation);

        const allUserAbsences = await Absence.find({
            ...attendanceMatch
        }).countDocuments();
        console.log('Total absences for this teacher (all time):', allUserAbsences);

        const anyAbsencesLast7Days = await Absence.find({
            org_id: orgId,
            date: { $gte: sevenDaysAgo }
        }).countDocuments();
        console.log('Total absences in ORG (last 7 days):', anyAbsencesLast7Days);

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.connection.close();
    }
}

debugTeacherStats();
