const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Teacher = require('../src/models/Teacher');
const Organization = require('../src/models/Organization');
const Subject = require('../src/models/Subject');

(async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_LOCAL_URI || 'mongodb://127.0.0.1:27017/schoolmanager';
        console.log(`Connecting to MongoDB...`);
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
        console.log('Connected to MongoDB');

        // 1. Get or Create System Owner (required for organization)
        let owner = await User.findOne({ email: 'mohammdrefaat265@gmail.com' });
        if (!owner) {
            owner = await User.findOne({ role: 'system_owner' });
        }
        if (!owner) {
            throw new Error('System owner not found. Please run createOwnerUser.js first.');
        }

        // 2. Ensure Organization
        let org = await Organization.findOne({ slug: 'test-school' });
        if (!org) {
            console.log('Creating Test School organization...');
            org = await Organization.create({
                name: 'Test School',
                slug: 'test-school',
                type: 'center',
                owner_id: owner._id,
                status: 'active'
            });
        }
        console.log(`Using Organization: ${org.name} (${org._id})`);

        // 3. Ensure Subject
        let subject = await Subject.findOne({ subject_code: 'MAT001', org_id: org._id });
        if (!subject) {
            console.log('Creating Mathematics subject...');
            subject = await Subject.create({
                subject_name: 'Mathematics',
                subject_name_ar: 'الرياضيات',
                subject_code: 'MAT001',
                org_id: org._id,
                category: 'core'
            });
        }
        console.log(`Using Subject: ${subject.subject_name} (${subject._id})`);

        // 4. Create Teacher User
        const teacherEmail = 'teacher@test.com';
        let teacherUser = await User.findOne({ email: teacherEmail });
        if (teacherUser) {
            console.log(`Teacher user already exists: ${teacherUser.email}`);
        } else {
            console.log(`Creating Teacher user: ${teacherEmail}`);
            teacherUser = await User.create({
                email: teacherEmail,
                username: 'test_teacher_' + Math.floor(Math.random() * 1000),
                password: 'TeacherPassword123!',
                role: 'teacher',
                org_id: org._id,
                personal_info: {
                    first_name: 'Test',
                    last_name: 'Teacher'
                },
                is_active: true
            });
        }

        // 5. Create Teacher Profile
        let teacherProfile = await Teacher.findOne({ user_id: teacherUser._id });
        if (teacherProfile) {
            console.log(`Teacher profile already exists for ${teacherEmail}`);
            // Ensure subject is linked
            if (!teacherProfile.subjects.includes(subject._id)) {
                teacherProfile.subjects.push(subject._id);
                await teacherProfile.save();
                console.log('Added subject to existing teacher profile');
            }
        } else {
            console.log('Creating Teacher profile...');
            const teacherCode = await Teacher.generateTeacherCode();
            teacherProfile = await Teacher.create({
                user_id: teacherUser._id,
                org_id: org._id,
                teacher_code: teacherCode,
                subjects: [subject._id],
                specialization: 'Mathematics',
                status: 'active'
            });
        }

        console.log('\nSuccess! Teacher Account Created/Updated:');
        console.log('-----------------------------------------');
        console.log(`Email: ${teacherEmail}`);
        console.log(`Password: TeacherPassword123!`);
        console.log(`Teacher Code: ${teacherProfile.teacher_code}`);
        console.log(`Organization: ${org.name}`);
        console.log(`Assigned Subject: ${subject.subject_name}`);
        console.log('-----------------------------------------');

        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        if (err.stack) console.error(err.stack);
        process.exit(1);
    }
})();
