const mongoose = require('mongoose');
const Class = require('./src/models/Class');
const Subject = require('./src/models/Subject');
const ClassSubject = require('./src/models/ClassSubject');
const Student = require('./src/models/Student');
const StudentSubject = require('./src/models/StudentSubject');
const User = require('./src/models/User');
const { ROLES } = require('./src/config/constants');

const MONGO_URI = 'mongodb://localhost:27017/school_manager';

async function verify() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB');

        // 1. Setup: Get or create a subject and a user
        let subject = await Subject.findOne();
        if (!subject) {
            subject = await Subject.create({
                subject_name: 'Test Subject',
                subject_code: 'TS101',
                credits: 3,
                description: 'Test Description'
            });
            console.log('Created test subject.');
        }

        let user = await User.findOne({ role: ROLES.STUDENT });
        if (!user) {
            user = await User.create({
                username: `testuser_${Date.now()}`,
                email: `test_${Date.now()}@example.com`,
                password: 'password123',
                role: ROLES.STUDENT,
                personal_info: {
                    first_name: 'Test',
                    last_name: 'Student'
                }
            });
            console.log('Created test user.');
        }

        console.log(`Using Subject: ${subject.subject_name} (${subject._id})`);
        console.log(`Using User: ${user.username} (${user._id})`);

        // 2. Test Class Creation with Subjects
        console.log('\n--- Testing Class Creation ---');
        const className = `Test Class ${Date.now()}`;
        const academicYear = '2025-2026';

        // Simulate Controller Logic
        const newClass = await Class.create({
            class_name: className,
            grade: 10,
            section: 'Z',
            academic_year: academicYear,
            capacity: 20
        });
        console.log(`Created Class: ${newClass.class_name} (${newClass._id})`);

        const classSubjects = [{
            class_id: newClass._id,
            subject_id: subject._id,
            academic_year: academicYear,
            status: 'active'
        }];
        await ClassSubject.insertMany(classSubjects);
        console.log('Created ClassSubject record.');

        // Verify ClassSubject
        const verifyCS = await ClassSubject.findOne({ class_id: newClass._id, subject_id: subject._id });
        if (verifyCS) {
            console.log('✅ ClassSubject verification passed!');
        } else {
            console.log('❌ ClassSubject verification failed!');
        }

        // 3. Test Student Creation with Enrolled Subjects
        console.log('\n--- Testing Student Creation ---');
        // Ensure user doesn't have a student profile for this test to avoid collision if it's a clean user
        await Student.deleteOne({ user_id: user._id });

        const newStudent = await Student.create({
            user_id: user._id,
            class_id: newClass._id,
            student_code: `ST${Date.now()}`
        });
        console.log(`Created Student: ${newStudent.student_code} (${newStudent._id})`);

        const studentSubjects = [{
            student_id: newStudent._id,
            class_subject_id: verifyCS._id,
            status: 'enrolled'
        }];
        await StudentSubject.insertMany(studentSubjects);
        console.log('Created StudentSubject record (Enrollment).');

        // Verify StudentSubject
        const verifySS = await StudentSubject.findOne({ student_id: newStudent._id, class_subject_id: verifyCS._id });
        if (verifySS) {
            console.log('✅ StudentSubject verification passed!');
        } else {
            console.log('❌ StudentSubject verification failed!');
        }

        // Cleanup
        console.log('\nCleaning up test data...');
        await StudentSubject.deleteOne({ _id: verifySS._id });
        await Student.deleteOne({ _id: newStudent._id });
        await ClassSubject.deleteOne({ _id: verifyCS._id });
        await Class.deleteOne({ _id: newClass._id });
        console.log('Done.');

    } catch (error) {
        console.error('Verification error:', error);
    } finally {
        await mongoose.connection.close();
    }
}

verify();
