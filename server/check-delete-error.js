const mongoose = require('mongoose');
const { Student, Class } = require('./src/models');
require('dotenv').config({ path: './.env' });

async function check() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const classId = '6993057844661cbbbbbb6bac';

        const [classDoc, activeStudentsCount] = await Promise.all([
            Class.findById(classId),
            Student.countDocuments({ class_id: classId, academic_status: 'active' })
        ]);

        if (!classDoc) {
            console.log('RESULT:CLASS_NOT_FOUND');
        } else {
            console.log('RESULT:SUCCESS');
            console.log('CLASS_NAME:', classDoc.class_name);
            console.log('ACTIVE_STUDENTS:', activeStudentsCount);
        }
    } catch (err) {
        console.error('ERROR:', err);
    } finally {
        process.exit(0);
    }
}

check();
