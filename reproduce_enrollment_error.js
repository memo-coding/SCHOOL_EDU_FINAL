require('dotenv').config();
const mongoose = require('mongoose');
const { Student, Subject, ClassSubject, StudentSubject } = require('./src/models');
const { enrollStudent } = require('./src/controllers/studentSubjectController');
const { getStudentDetails } = require('./src/controllers/studentController');
const connectDB = require('./src/config/database');

// Mock Req/Res
const mockReq = (params = {}, body = {}) => ({ params, body, query: {} });
const mockRes = () => {
    const res = {};
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (data) => { res.body = data; return res; };
    return res;
};

async function reproduceError() {
    await connectDB();
    try {
        console.log('--- Reproducing "Student already enrolled" Error ---');

        // 1. Get a Student
        const student = await Student.findOne().populate('class_id');
        console.log(`Student: ${student.student_code} (Class: ${student.class_id.class_name}, Year: ${student.class_id.academic_year})`);

        // 2. Find a "Science" subject
        const subject = await Subject.findOne({ subject_name: 'Science' });
        if (!subject) {
            console.log('Science subject not found, cannot test.');
            return;
        }
        console.log(`Subject: ${subject.subject_name}`);

        // 3. Check what getStudentDetails sees
        const detailReq = mockReq({ id: student._id });
        const detailRes = mockRes();
        await getStudentDetails(detailReq, detailRes);

        const detailsSubjects = detailRes.body.data.subjects || [];
        const isEnrolledInDetails = detailsSubjects.some(s => s.subject_id._id.toString() === subject._id.toString());
        console.log(`Is "Science" in getStudentDetails? ${isEnrolledInDetails}`);

        // 4. Attempt to Enroll (Mocking Frontend Action)
        console.log('\n--- Attempting Enroll ---');
        const enrollReq = mockReq(
            { studentId: student._id },
            { subject_id: subject._id }
        );
        const enrollRes = mockRes();
        await enrollStudent(enrollReq, enrollRes);
        console.log(`Enroll Result: ${enrollRes.statusCode} ${enrollRes.body.message}`);

        if (enrollRes.statusCode === 400 && enrollRes.body.message === 'Student already enrolled' && !isEnrolledInDetails) {
            console.log('\n!!! REPRODUCTION SUCCESS !!!');
            console.log('Backend says "Already enrolled" but getStudentDetails said "Not enrolled".');

            // Dig Deeper
            console.log('\n--- Investigation ---');
            const classSubjects = await ClassSubject.find({
                class_id: student.class_id._id,
                subject_id: subject._id
            });
            console.log(`Found ${classSubjects.length} ClassSubjects for this Class+Subject.`);
            classSubjects.forEach(cs => console.log(` - ID: ${cs._id}, Year: ${cs.academic_year}, Status: ${cs.status}`));

            const studentSubjects = await StudentSubject.find({
                student_id: student._id
            }).populate('class_subject_id');

            // Check if any relate to our subject
            const relatedEnrollments = studentSubjects.filter(ss =>
                ss.class_subject_id && ss.class_subject_id.subject_id &&
                ss.class_subject_id.subject_id.toString() === subject._id.toString()
            );
            console.log(`Found ${relatedEnrollments.length} StudentSubjects related to Science.`);
            relatedEnrollments.forEach(ss => {
                console.log(` - Enrollment ID: ${ss._id}, ClassSubject ID: ${ss.class_subject_id._id}, Status: ${ss.status}`);
            });
        }

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}

reproduceError();
