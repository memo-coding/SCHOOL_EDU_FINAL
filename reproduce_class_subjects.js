require('dotenv').config();
const mongoose = require('mongoose');
const { Student, Class, Subject, ClassSubject, User } = require('./src/models');
const connectDB = require('./src/config/database');

async function reproduce() {
    await connectDB();

    try {
        console.log('--- Reproduction Script: Grade 4 Subject Management ---');

        // 1. Find or Create Class "Grade 4 - Section A"
        let grade4Class = await Class.findOne({ grade: 4, section: 'A' });
        if (!grade4Class) {
            console.log('Creating Class Grade 4 - Section A...');
            grade4Class = await Class.create({
                class_name: 'Grade 4A',
                grade: 4,
                section: 'A',
                academic_year: '2025-2026',
                capacity: 30
            });
        }
        console.log(`Class ID: ${grade4Class._id}`);

        // 2. Find or Create a Test Student in this Class
        let student = await Student.findOne({ class_id: grade4Class._id });
        if (!student) {
            // Need a user first
            const user = await User.findOne({ email: 'test_grade4@school.com' });
            let userId = user ? user._id : null;

            if (!userId) {
                const newUser = await User.create({
                    username: 'test_grade4',
                    email: 'test_grade4@school.com',
                    password: 'password123',
                    role: 'student',
                    personal_info: { first_name: 'Test', last_name: 'Grade4' }
                });
                userId = newUser._id;
            }

            console.log('Creating Test Student in Grade 4A...');
            student = await Student.create({
                user_id: userId,
                class_id: grade4Class._id,
                student_code: await Student.generateStudentCode()
            });
        }
        console.log(`Student ID: ${student._id}`);

        // 3. Find or Create a Subject "Science"
        let subject = await Subject.findOne({ subject_name: 'Science' });
        if (!subject) {
            console.log('Creating Subject Science...');
            subject = await Subject.create({
                subject_name: 'Science',
                subject_code: 'SCI004',
                credits: 3
            });
        }
        console.log(`Subject ID: ${subject._id}`);

        // 4. Simulate "Manage Subjects" - Add Subject to Class
        // Check if already exists
        let classSubject = await ClassSubject.findOne({
            class_id: grade4Class._id,
            subject_id: subject._id
        });

        if (!classSubject) {
            console.log('Adding Science to Grade 4A (ClassSubject)...');
            classSubject = await ClassSubject.create({
                class_id: grade4Class._id,
                subject_id: subject._id,
                academic_year: grade4Class.academic_year
            });
        } else {
            console.log('Subject already assigned to class.');
        }

        // 5. Verify Student Details (Simulate getStudentDetails controller logic)
        console.log('\nVerifying Student Subjects...');
        const studentSubjects = await ClassSubject.find({
            class_id: student.class_id,
            status: 'active'
        }).populate('subject_id', 'subject_name subject_code');

        const hasScience = studentSubjects.some(cs => cs.subject_id._id.toString() === subject._id.toString());

        if (hasScience) {
            console.log('SUCCESS: Student has "Science" in their subjects.');
        } else {
            console.log('FAILURE: "Science" NOT found in student subjects.');
        }

        console.log(`Total Subjects for Student: ${studentSubjects.length}`);
        studentSubjects.forEach(s => console.log(` - ${s.subject_id.subject_name}`));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.connection.close();
    }
}

reproduce();
