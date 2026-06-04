const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const {
    Organization,
    User,
    Student,
    Teacher,
    Class,
    Subject,
    ClassSubject,
    Fee,
    Schedule,
    Setting,
    Permission,
    Course
} = require('../models');

const samples = {
    subjects: [
        { subject_name: 'Mathematics', subject_code: 'MATH101' },
        { subject_name: 'Physics', subject_code: 'PHYS101' },
        { subject_name: 'Chemistry', subject_code: 'CHEM101' },
        { subject_name: 'Biology', subject_code: 'BIOL101' },
        { subject_name: 'English Literature', subject_code: 'ENGL101' },
        { subject_name: 'History', subject_code: 'HIST101' }
    ],
    classes: [
        { class_name: 'Grade 10-A', section: 'A', grade: 10, capacity: 30, academic_year: '2023-2024', monthly_tuition_fee: 1000, session_fee: 50 },
        { class_name: 'Grade 10-B', section: 'B', grade: 10, capacity: 30, academic_year: '2023-2024', monthly_tuition_fee: 1000, session_fee: 50 },
        { class_name: 'Grade 11-A', section: 'A', grade: 11, capacity: 25, academic_year: '2023-2024', monthly_tuition_fee: 1200, session_fee: 60 },
        { class_name: 'Grade 12-A', section: 'A', grade: 12, capacity: 20, academic_year: '2023-2024', monthly_tuition_fee: 1500, session_fee: 75 }
    ]
};

async function seed() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected.');

        // 1. Clear existing data
        console.log('Clearing existing data...');
        await Promise.all([
            Organization.deleteMany({}),
            User.deleteMany({}),
            Student.deleteMany({}),
            Teacher.deleteMany({}),
            Class.deleteMany({}),
            Subject.deleteMany({}),
            ClassSubject.deleteMany({}),
            Fee.deleteMany({}),
            Schedule.deleteMany({}),
            Course.deleteMany({})
        ]);

        // 2. Create System Owner (Platform Owner)
        console.log('Creating System Owner...');
        const systemOwnerUser = await User.create({
            username: 'owner',
            email: 'owner@school.com',
            password: 'password123',
            role: 'system_owner',
            personal_info: {
                first_name: 'System',
                last_name: 'Owner',
                phones: [{ number: '1234567890', type: 'work' }]
            }
        });

        // 3. Create Super Admin (Global and Org Owner)
        console.log('Creating Super Admin...');
        const superAdminUser = await User.create({
            username: 'superadmin',
            email: 'superadmin@school.com',
            password: 'password123',
            role: 'super_admin',
            personal_info: {
                first_name: 'Super',
                last_name: 'Admin',
                phones: [{ number: '1234567891', type: 'work' }]
            }
        });

        // 4. Create Default Organization
        console.log('Creating Default Organization...');
        const org = await Organization.create({
            name: 'Test School',
            slug: 'test-school',
            type: 'center',
            owner_id: superAdminUser._id,
            status: 'active'
        });
        console.log(`Created Organization: ${org.name} (${org._id})`);

        // Assign superadmin to the org
        superAdminUser.org_id = org._id;
        await superAdminUser.save();

        // Create Regular Admin for this Org
        console.log('Creating Admin...');
        const adminUser = await User.create({
            username: 'admin',
            email: 'admin@school.com',
            password: 'password123',
            role: 'admin',
            org_id: org._id,
            personal_info: {
                first_name: 'School',
                last_name: 'Admin',
                phones: [{ number: '1234567892', type: 'work' }]
            }
        });

        // 5. Create Subjects
        console.log('Creating Subjects...');
        const subjectsWithOrg = samples.subjects.map(s => ({ ...s, org_id: org._id }));
        const createdSubjects = await Subject.insertMany(subjectsWithOrg);

        // 6. Create Classes
        console.log('Creating Classes...');
        const classesWithOrg = samples.classes.map(c => ({ ...c, org_id: org._id }));
        const createdClasses = await Class.insertMany(classesWithOrg);

        // 7. Create Teachers
        console.log('Creating Teachers...');
        const teachersData = [
            { first: 'John', last: 'Doe', subject: createdSubjects[0], email: 'john.doe@school.com' },
            { first: 'Jane', last: 'Smith', subject: createdSubjects[1], email: 'jane.smith@school.com' },
            { first: 'Robert', last: 'Brown', subject: createdSubjects[2], email: 'robert.brown@school.com' }
        ];

        const createdTeachers = [];
        for (const [index, t] of teachersData.entries()) {
            const user = await User.create({
                username: `teacher${index + 1}`,
                email: t.email,
                password: 'password123',
                role: 'teacher',
                org_id: org._id,
                personal_info: {
                    first_name: t.first,
                    last_name: t.last,
                    phones: [{ number: `010000000${index}`, type: 'mobile' }]
                }
            });

            const teacher = await Teacher.create({
                user_id: user._id,
                org_id: org._id,
                teacher_code: `TCH24000${index + 1}`,
                subjects: [t.subject._id],
                specialization: t.subject.subject_name
            });
            createdTeachers.push(teacher);
        }

        // 8. Create Students
        console.log('Creating Students...');
        const studentsData = [
            { first: 'Alice', last: 'Johnson', class: createdClasses[0], email: 'alice@student.com' },
            { first: 'Bob', last: 'Wilson', class: createdClasses[0], email: 'bob@student.com' },
            { first: 'Charlie', last: 'Davis', class: createdClasses[1], email: 'charlie@student.com' }
        ];

        const createdStudents = [];
        for (const [index, s] of studentsData.entries()) {
            const user = await User.create({
                username: `student${index + 1}`,
                email: s.email,
                password: 'password123',
                role: 'student',
                org_id: org._id,
                personal_info: {
                    first_name: s.first,
                    last_name: s.last,
                    phones: [{ number: `011000000${index}`, type: 'mobile' }]
                }
            });

            const student = await Student.create({
                user_id: user._id,
                org_id: org._id,
                student_code: `STU240000${index + 1}`,
                class_id: s.class._id,
                whatsapp_notification_phone: `012000000${index}`,
                parent_info: {
                    father: { name: `Mr. ${s.last}`, phone: `012000000${index}`, email: `father_${index}@gmail.com` }
                }
            });
            createdStudents.push(student);

            // Create some initial fees for students
            await Fee.create({
                student_id: student._id,
                org_id: org._id,
                academic_year: '2023-2024',
                term: 'first',
                fee_type: 'tuition',
                amount: 5000,
                due_date: new Date('2024-09-01'),
                created_by: superAdminUser._id
            });
        }

        // 9. Assign Subjects to Classes & Create Schedule
        console.log('Assigning Subjects and creating Schedules...');
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

        for (const cls of createdClasses) {
            for (let i = 0; i < 3; i++) {
                const subject = createdSubjects[i % createdSubjects.length];
                const teacher = createdTeachers[i % createdTeachers.length];

                const classSubject = await ClassSubject.create({
                    class_id: cls._id,
                    subject_id: subject._id,
                    org_id: org._id,
                    teachers: [{ teacher_id: teacher._id, is_primary: true }],
                    academic_year: '2023-2024'
                });

                // Create a Course for this ClassSubject
                await mongoose.model('Course').create({
                    class_subject_id: classSubject._id,
                    org_id: org._id,
                    title: `${subject.subject_name} for ${cls.class_name}`,
                    description: `Comprehensive materials for ${subject.subject_name}.`,
                    teacher_id: teacher._id
                });

                // Add to Schedule
                await Schedule.create({
                    class_id: cls._id,
                    subject_id: subject._id,
                    org_id: org._id,
                    teacher_id: teacher._id,
                    day: days[i % days.length],
                    start_time: '08:00',
                    end_time: '09:30',
                    room: `Room ${100 + i}`,
                    academic_year: '2023-2024'
                });
            }
        }

        console.log('\n✅ Seeding completed successfully!\n');
        if (process.env.NODE_ENV !== 'production') {
            console.log('═══════════════════════════════════════════════════════');
            console.log('📋 TEST ACCOUNTS CREATED:');
            console.log('═══════════════════════════════════════════════════════\n');

            console.log('🔴 SYSTEM OWNER:');
            console.log('   Username: owner');
            console.log('   Email: owner@school.com');
            console.log('   Password: password123\n');

            console.log('🔴 SUPER ADMIN:');
            console.log('   Username: superadmin');
            console.log('   Email: superadmin@school.com');
            console.log('   Password: password123\n');

            console.log('🟠 ADMIN:');
            console.log('   Username: admin');
            console.log('   Email: admin@school.com');
            console.log('   Password: password123\n');

            console.log('🟢 TEACHERS:');
            console.log('   Username: teacher1 | Email: john.doe@school.com | Password: password123');
            console.log('   Username: teacher2 | Email: jane.smith@school.com | Password: password123');
            console.log('   Username: teacher3 | Email: robert.brown@school.com | Password: password123\n');

            console.log('🔵 STUDENTS:');
            console.log('   Username: student1 | Email: alice@student.com | Password: password123');
            console.log('   Username: student2 | Email: bob@student.com | Password: password123');
            console.log('   Username: student3 | Email: charlie@student.com | Password: password123\n');

            console.log('═══════════════════════════════════════════════════════\n');
        }

        process.exit(0);
    } catch (error) {
        console.error('Seeding failed:', error);
        process.exit(1);
    }
}

seed();
