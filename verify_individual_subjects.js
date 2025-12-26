require('dotenv').config();
const mongoose = require('mongoose');
const { Student, ClassSubject, StudentSubject } = require('./src/models');
const { enrollStudent, unenrollStudent, getStudentSubjects } = require('./src/controllers/studentSubjectController');
const connectDB = require('./src/config/database');

// Mock Req/Res
const mockReq = (params = {}, body = {}) => ({ params, body });
const mockRes = () => {
    const res = {};
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (data) => { res.body = data; return res; };
    return res;
};

async function verify() {
    await connectDB();
    try {
        console.log('--- Verifying Student-Specific Subjects ---');

        // 1. Get a Student (Grade 4)
        const student = await Student.findOne().populate('class_id');
        console.log(`Student: ${student.student_code} (Class: ${student.class_id.class_name})`);

        // 2. Check Enrolled Subjects (Migration Check)
        const enrolled = await StudentSubject.find({ student_id: student._id }).populate({
            path: 'class_subject_id',
            populate: { path: 'subject_id' }
        });
        console.log(`Initial Enrolled Subjects: ${enrolled.length}`);
        enrolled.forEach(e => console.log(` - ${e.class_subject_id.subject_id.subject_name}`));

        if (enrolled.length === 0) {
            console.log('WARNING: No subjects found. Migration might have failed or student had no class subjects.');
        }

        // 3. Pick a subject to Remove (Unenroll)
        if (enrolled.length > 0) {
            const subjectToRemove = enrolled[0];
            console.log(`\nTesting Unenrollment: Removing ${subjectToRemove.class_subject_id.subject_id.subject_name}...`);

            const req = mockReq({
                studentId: student._id,
                classSubjectId: subjectToRemove.class_subject_id._id
            });
            const res = mockRes();

            await unenrollStudent(req, res);
            console.log(`Status: ${res.statusCode}`, res.body);

            const countAfter = await StudentSubject.countDocuments({ student_id: student._id });
            console.log(`Subjects count after unenroll: ${countAfter}`);
        }

        // 4. Test Enrollment (Add it back)
        if (enrolled.length > 0) {
            const subjectToAdd = enrolled[0].class_subject_id; // The one we just removed
            console.log(`\nTesting Enrollment: Adding back...`);

            const req = mockReq(
                { studentId: student._id },
                { class_subject_id: subjectToAdd._id }
            );
            const res = mockRes();

            await enrollStudent(req, res);
            console.log(`Status: ${res.statusCode}`, res.body);

            const countFinal = await StudentSubject.countDocuments({ student_id: student._id });
            console.log(`Subjects count final: ${countFinal}`);
        }

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}

verify();
