const mongoose = require('mongoose');
const User = require('../src/models/User');
const Teacher = require('../src/models/Teacher');
const Student = require('../src/models/Student');
const Class = require('../src/models/Class');
const ClassSubject = require('../src/models/ClassSubject');
const { getContactsForUser } = require('../src/controllers/chatController');
const { ROLES } = require('../src/config/constants');
require('dotenv').config();

async function verifyContacts() {
    console.log('--- Verifying Teacher Chat Contacts ---');

    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        // 1. Find or Create a System Owner
        let systemOwner = await User.findOne({ role: ROLES.SYSTEM_OWNER });
        if (!systemOwner) {
            console.log('Creating temporary System Owner for test');
            systemOwner = await User.create({
                username: 'test_system_owner',
                email: 'system_owner@test.com',
                password: 'password123',
                role: ROLES.SYSTEM_OWNER,
                personal_info: { first_name: 'System', last_name: 'Owner' },
                org_id: new mongoose.Types.ObjectId()
            });
        }
        const org_id = systemOwner.org_id;

        // 2. Create a Teacher
        console.log('Creating test teacher');
        const teacherUser = await User.create({
            username: 'test_teacher_chat',
            email: 'teacher_chat@test.com',
            password: 'password123',
            role: ROLES.TEACHER,
            personal_info: { first_name: 'Test', last_name: 'Teacher' },
            org_id: org_id
        });

        const teacherRecord = await Teacher.create({
            user_id: teacherUser._id,
            org_id: org_id,
            teacher_code: 'TCH_TEST_01'
        });

        // 3. Create a Class where teacher is Head Teacher
        console.log('Creating class with teacher as head teacher');
        const classHead = await Class.create({
            class_name: 'Head Class',
            grade: 1,
            section: 'A',
            org_id: org_id,
            academic_year: '2023-2024',
            head_teacher: teacherRecord._id
        });

        // 4. Create a Class where teacher is NOT Head Teacher but teaches
        console.log('Creating class where teacher teaches');
        const classTeach = await Class.create({
            class_name: 'Teach Class',
            grade: 2,
            section: 'B',
            org_id: org_id,
            academic_year: '2023-2024'
        });

        // 5. Create students for both
        const student1User = await User.create({
            username: 'student_head',
            email: 'student_head@test.com',
            password: 'password123',
            role: ROLES.STUDENT,
            personal_info: { first_name: 'Student', last_name: 'Head' },
            org_id: org_id
        });
        await Student.create({
            user_id: student1User._id,
            org_id: org_id,
            student_code: 'STU_HEAD_01',
            class_id: classHead._id,
            whatsapp_notification_phone: '123456789'
        });

        const student2User = await User.create({
            username: 'student_teach',
            email: 'student_teach@test.com',
            password: 'password123',
            role: ROLES.STUDENT,
            personal_info: { first_name: 'Student', last_name: 'Teach' },
            org_id: org_id
        });
        await Student.create({
            user_id: student2User._id,
            org_id: org_id,
            student_code: 'STU_TEACH_01',
            class_id: classTeach._id,
            whatsapp_notification_phone: '123456789'
        });

        // 6. Assign teacher to classTeach via ClassSubject
        await ClassSubject.create({
            class_id: classTeach._id,
            org_id: org_id,
            subject_id: new mongoose.Types.ObjectId(), // dummy subject
            teachers: [{ teacher_id: teacherRecord._id }],
            academic_year: '2023-2024'
        });

        // 7. Get contacts for teacher
        console.log('Fetching contacts for teacher...');
        const contacts = await getContactsForUser(teacherUser);

        console.log(`Found ${contacts.length} contacts`);

        const hasSystemOwner = contacts.some(c => c.role === ROLES.SYSTEM_OWNER);
        const hasStudentHead = contacts.some(c => c.username === 'student_head');
        const hasStudentTeach = contacts.some(c => c.username === 'student_teach');

        console.log('System Owner found (should be false):', hasSystemOwner);
        console.log('Student from Head Teacher class found:', hasStudentHead);
        console.log('Student from Teaching class found:', hasStudentTeach);

        if (!hasSystemOwner && hasStudentHead && hasStudentTeach) {
            console.log('SUCCESS: All expected contacts found and System Owner is hidden!');
        } else {
            console.error('FAILURE: Verification failed!');
            if (hasSystemOwner) console.error('- System Owner was found but should be hidden');
            if (!hasStudentHead) console.error('- Student from Head class missing');
            if (!hasStudentTeach) console.error('- Student from Teach class missing');
        }

        // Cleanup
        console.log('Cleaning up test data...');
        const orgIdsToDelete = [org_id];
        await User.deleteMany({ org_id: { $in: orgIdsToDelete } });
        await Teacher.deleteMany({ org_id: { $in: orgIdsToDelete } });
        await Student.deleteMany({ org_id: { $in: orgIdsToDelete } });
        await Class.deleteMany({ org_id: { $in: orgIdsToDelete } });
        await ClassSubject.deleteMany({ org_id: { $in: orgIdsToDelete } });
        if (systemOwner.username === 'test_system_owner') {
            await User.deleteOne({ _id: systemOwner._id });
        }

        process.exit(!hasSystemOwner && hasStudentHead && hasStudentTeach ? 0 : 1);
    } catch (error) {
        console.error('Verification failed:', error);
        process.exit(1);
    }
}

verifyContacts();
