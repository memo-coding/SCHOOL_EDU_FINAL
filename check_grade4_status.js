require('dotenv').config();
const mongoose = require('mongoose');
const { Student, Class, ClassSubject } = require('./src/models');
const connectDB = require('./src/config/database');

async function checkStatus() {
    await connectDB();
    try {
        console.log('--- Checking Grade 4 - Section A Status ---');

        const grade4 = await Class.findOne({ grade: 4, section: 'A' });
        if (!grade4) {
            console.log('Class Grade 4 - Section A NOT FOUND.');
            return;
        }
        console.log(`Class Found: ${grade4.class_name} (ID: ${grade4._id})`);

        const subjects = await ClassSubject.find({ class_id: grade4._id })
            .populate('subject_id', 'subject_name subject_code');

        console.log(`\nAssigned Subjects: ${subjects.length}`);
        subjects.forEach(s => console.log(` - ${s.subject_id.subject_name} (${s.subject_id.subject_code})`));

        const students = await Student.find({ class_id: grade4._id });
        console.log(`\nStudents in Class: ${students.length}`);

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}
checkStatus();
