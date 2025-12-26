require('dotenv').config();
const mongoose = require('mongoose');
const { Student, ClassSubject } = require('./src/models');
const connectDB = require('./src/config/database');

async function test() {
    await connectDB();

    const students = await Student.find().populate('class_id');
    console.log('\\n=== Testing Student Details API Logic ===\\n');

    if (students.length > 0) {
        const student = students[0];
        console.log('Student ID:', student._id.toString());
        console.log('Student Name:', student.user_id ? 'Populated' : 'Not Populated');
        console.log('Class ID:', student.class_id._id.toString());
        console.log('Class Name:', student.class_id.class_name);

        // Replicate the exact query from getStudentDetails
        const classSubjects = await ClassSubject.find({
            class_id: student.class_id._id,
            status: 'active'
        })
            .populate('subject_id', 'subject_name subject_code credits')
            .populate('teachers.teacher_id', 'teacher_code');

        console.log('\\nClass Subjects Query Result:');
        console.log('Total found:', classSubjects.length);
        console.log('\\nSubjects:');
        classSubjects.forEach((cs, idx) => {
            console.log(`${idx + 1}. ${cs.subject_id?.subject_name || 'NULL'} (${cs.subject_id?.subject_code || 'NULL'}) - ${cs.subject_id?.credits || 0} credits`);
            console.log(`   Status: ${cs.status}`);
            console.log(`   Teachers: ${cs.teachers?.length || 0}`);
        });
    }

    process.exit(0);
}

test().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
