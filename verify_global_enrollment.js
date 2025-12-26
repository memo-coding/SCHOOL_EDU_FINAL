require('dotenv').config();
const mongoose = require('mongoose');
const { Student, Class, Subject, ClassSubject, StudentSubject } = require('./src/models');
const { enrollStudent } = require('./src/controllers/studentSubjectController');
const connectDB = require('./src/config/database');

// Mock Req/Res
const mockReq = (params = {}, body = {}) => ({ params, body });
const mockRes = () => {
    const res = {};
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (data) => { res.body = data; return res; };
    return res;
};

async function verifyGlobal() {
    await connectDB();
    try {
        console.log('--- Verifying Global Subject Enrollment ---');

        // 1. Get a Student
        const student = await Student.findOne().populate('class_id');
        console.log(`Student: ${student.student_code} (Class: ${student.class_id.class_name})`);

        // 2. Find a subject NOT in the class
        const classSubjects = await ClassSubject.find({ class_id: student.class_id._id });
        const existingSubjectIds = classSubjects.map(cs => cs.subject_id.toString());

        let newSubject = await Subject.findOne({ _id: { $nin: existingSubjectIds } });

        if (!newSubject) {
            console.log('Creating a new subject "Robotics" for testing...');
            newSubject = await Subject.create({
                subject_name: 'Robotics',
                subject_code: 'ROB101',
                credits: 2
            });
        }
        console.log(`Target Subject: ${newSubject.subject_name} (${newSubject._id})`);

        // 3. Attempt Enroll with subject_id
        console.log(`\nAttempting Enroll (via subject_id)...`);

        const req = mockReq(
            { studentId: student._id },
            { subject_id: newSubject._id } // Only sending subject_id
        );
        const res = mockRes();

        await enrollStudent(req, res);
        console.log(`Status: ${res.statusCode}`, res.body);

        // 4. Verify ClassSubject created
        const newClassSubject = await ClassSubject.findOne({
            class_id: student.class_id._id,
            subject_id: newSubject._id
        });

        if (newClassSubject) {
            console.log(`SUCCESS: ClassSubject auto-created (ID: ${newClassSubject._id})`);
        } else {
            console.log('FAILURE: ClassSubject not created.');
        }

        // 5. Verify Enrollment
        const newEnrollment = await StudentSubject.findOne({
            student_id: student._id,
            class_subject_id: newClassSubject?._id
        });

        if (newEnrollment) {
            console.log('SUCCESS: Student enrolled in new subject.');
        } else {
            console.log('FAILURE: StudentSubject record missing.');
        }

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}

verifyGlobal();
