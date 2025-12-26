require('dotenv').config();
const mongoose = require('mongoose');
const { Student, ClassSubject, StudentSubject } = require('./src/models');
const connectDB = require('./src/config/database');

async function migrate() {
    await connectDB();
    try {
        console.log('--- Migrating Class Subjects to Student Subjects ---');

        // 1. Get all students with classes
        const students = await Student.find({ class_id: { $exists: true } });
        console.log(`Found ${students.length} students.`);

        let insertedCount = 0;
        let skippedCount = 0;

        for (const student of students) {
            // 2. Get all subjects for this student's class
            const classSubjects = await ClassSubject.find({
                class_id: student.class_id,
                status: 'active'
            });

            if (classSubjects.length > 0) {
                // 3. Create StudentSubject records
                for (const cs of classSubjects) {
                    try {
                        const exists = await StudentSubject.findOne({
                            student_id: student._id,
                            class_subject_id: cs._id
                        });

                        if (!exists) {
                            await StudentSubject.create({
                                student_id: student._id,
                                class_subject_id: cs._id,
                                status: 'enrolled'
                            });
                            insertedCount++;
                        } else {
                            skippedCount++;
                        }
                    } catch (e) {
                        console.error(`Error enrolling student ${student.student_code}:`, e.message);
                    }
                }
            }
        }

        console.log(`Migration Complete.`);
        console.log(`Inserted: ${insertedCount}`);
        console.log(`Skipped: ${skippedCount}`);

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}

migrate();
