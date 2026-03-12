const mongoose = require('mongoose');
require('dotenv').config();
const {
    User, Student, Class, Subject, ClassSubject, StudentSubject,
    Absence, Fee, Exam, ExamResult, Schedule, Material, Course,
    Product, Organization, Notification, ActivityLog
} = require('../src/models');

const migrate = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to DB');

        const org = await Organization.findOne();
        if (!org) {
            console.error('No organization found. Please create one first.');
            process.exit(1);
        }

        const org_id = org._id;
        console.log(`Using Organization ID: ${org_id} (${org.name})`);

        const modelsToMigrate = [
            { name: 'User', model: User },
            { name: 'Student', model: Student },
            { name: 'Class', model: Class },
            { name: 'Subject', model: Subject },
            { name: 'ClassSubject', model: ClassSubject },
            { name: 'StudentSubject', model: StudentSubject },
            { name: 'Absence', model: Absence },
            { name: 'Fee', model: Fee },
            { name: 'Exam', model: Exam },
            { name: 'ExamResult', model: ExamResult },
            { name: 'Schedule', model: Schedule },
            { name: 'Material', model: Material },
            { name: 'Course', model: Course },
            { name: 'Product', model: Product },
            { name: 'Notification', model: Notification },
            { name: 'ActivityLog', model: ActivityLog }
        ];

        for (const item of modelsToMigrate) {
            const count = await item.model.countDocuments({ org_id: { $exists: false } });
            const countNull = await item.model.countDocuments({ org_id: null });

            console.log(`Migrating ${item.name}: ${count + countNull} records...`);

            await item.model.updateMany(
                { $or: [{ org_id: { $exists: false } }, { org_id: null }] },
                { $set: { org_id: org_id } }
            );
        }

        console.log('Migration complete successfully');
        process.exit(0);
    } catch (e) {
        console.error('Migration failed:', e);
        process.exit(1);
    }
};

migrate();
