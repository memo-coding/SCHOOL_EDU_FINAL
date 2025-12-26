const mongoose = require('mongoose');
require('dotenv').config();

const { ClassSubject, Student, Class, Subject } = require('./src/models');

async function checkClassSubjects() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected successfully\n');

        // Get all students
        const students = await Student.find()
            .populate('class_id', 'class_name')
            .limit(5);

        console.log(`Found ${students.length} students\n`);

        for (const student of students) {
            console.log(`\n=== Student: ${student.student_code} ===`);
            console.log(`Class: ${student.class_id ? student.class_id.class_name : 'No class assigned'}`);

            if (student.class_id) {
                const classSubjects = await ClassSubject.find({
                    class_id: student.class_id._id
                }).populate('subject_id', 'subject_name subject_code');

                console.log(`Class Subjects: ${classSubjects.length}`);
                classSubjects.forEach(cs => {
                    console.log(`  - ${cs.subject_id.subject_name} (${cs.subject_id.subject_code}) - Status: ${cs.status}`);
                });
            }
        }

        // Check all ClassSubjects in the database
        const allClassSubjects = await ClassSubject.find()
            .populate('class_id', 'class_name')
            .populate('subject_id', 'subject_name subject_code');

        console.log(`\n\n=== Total ClassSubjects in DB: ${allClassSubjects.length} ===`);
        allClassSubjects.forEach(cs => {
            console.log(`Class: ${cs.class_id.class_name} - Subject: ${cs.subject_id.subject_name} - Status: ${cs.status}`);
        });

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.connection.close();
        console.log('\nConnection closed');
    }
}

checkClassSubjects();
