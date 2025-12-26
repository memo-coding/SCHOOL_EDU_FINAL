require('dotenv').config();
const mongoose = require('mongoose');
const { ClassSubject } = require('./src/models');
const connectDB = require('./src/config/database');

async function checkDuplicates() {
    await connectDB();
    try {
        console.log('--- Checking for Duplicate ClassSubjects ---');

        const duplicates = await ClassSubject.aggregate([
            {
                $group: {
                    _id: {
                        class_id: "$class_id",
                        subject_id: "$subject_id",
                        academic_year: "$academic_year"
                    },
                    count: { $sum: 1 },
                    ids: { $push: "$_id" }
                }
            },
            {
                $match: {
                    count: { $gt: 1 }
                }
            }
        ]);

        if (duplicates.length > 0) {
            console.log(`Found ${duplicates.length} sets of duplicates!`);
            duplicates.forEach(d => {
                console.log(`Class: ${d._id.class_id}, Subject: ${d._id.subject_id}, Year: ${d._id.academic_year}`);
                console.log(`IDs: ${d.ids.join(', ')}`);
            });
        } else {
            console.log('No duplicates found based on {class_id, subject_id, academic_year}.');
        }

        console.log('\n--- Checking for Orphaned ClassSubjects (Missing Subject Ref) ---');
        // Find ClassSubjects where populate('subject_id') fails
        const allCS = await ClassSubject.find().populate('subject_id');
        const orphaned = allCS.filter(cs => !cs.subject_id);

        if (orphaned.length > 0) {
            console.log(`Found ${orphaned.length} ClassSubjects with invalid Subject references.`);
            orphaned.forEach(cs => console.log(`ID: ${cs._id}, SubjectID: ${cs.subject_id} (Raw)`));
        } else {
            console.log('No orphaned ClassSubjects found.');
        }

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}

checkDuplicates();
