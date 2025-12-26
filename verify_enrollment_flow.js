require('dotenv').config();
const mongoose = require('mongoose');
const { Student, Subject, StudentSubject } = require('./src/models');
const { enrollStudent } = require('./src/controllers/studentSubjectController');
const { getStudentDetails } = require('./src/controllers/studentController');
const connectDB = require('./src/config/database');

const mockReq = (params = {}, body = {}) => ({ params, body, query: {} });
const mockRes = () => {
    const res = {};
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (data) => { res.body = data; return res; };
    return res;
};

async function verifyFlow() {
    await connectDB();
    try {
        console.log('--- Verifying Enrollment Flow ---');

        // 1. Pick a student (ensure they have a class)
        const student = await Student.findOne({ class_id: { $exists: true } }).populate('class_id');
        if (!student) { console.log('No eligible student found.'); return; }

        // 2. Pick a subject
        const subject = await Subject.findOne();

        console.log(`Student: ${student.student_code}`);
        console.log(`Subject: ${subject.subject_name}`);

        // 3. Clear existing enrollment for test
        await StudentSubject.deleteMany({ student_id: student._id });
        console.log('Cleared existing enrollments.');

        // 4. Enroll
        console.log(`Enrolling...`);
        const enrollReq = mockReq({ studentId: student._id }, { subject_id: subject._id });
        const enrollRes = mockRes();
        await enrollStudent(enrollReq, enrollRes);

        if (enrollRes.statusCode !== 201 && enrollRes.statusCode !== 200) {
            console.error(`Enrollment Failed: ${enrollRes.body.message}`);
            return;
        }
        console.log(`Enrollment Success: ${enrollRes.body.message}`);

        // 5. Fetch Details
        console.log('Fetching Details...');
        const detailReq = mockReq({ id: student._id });
        const detailRes = mockRes();
        await getStudentDetails(detailReq, detailRes);

        const subjects = detailRes.body.data.subjects;
        const found = subjects.find(s => s.subject_id._id.toString() === subject._id.toString());

        console.log(`Found ${subjects.length} subjects in details.`);
        if (found) {
            console.log('SUCCESS: Subject is visible in details.');
        } else {
            console.error('FAILURE: Subject is NOT visible in details.');
            console.log('Debug Info:');
            console.log('Returned Subjects:', JSON.stringify(subjects, null, 2));
        }

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.connection.close();
    }
}

verifyFlow();
