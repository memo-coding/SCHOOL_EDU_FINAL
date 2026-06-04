const mongoose = require('mongoose');
require('dotenv').config();
const connectDB = require('./src/config/database');
const Course = require('./src/models/Course');
const Teacher = require('./src/models/Teacher');
const User = require('./src/models/User');

async function inspect() {
    try {
        await connectDB();
        
        const user = await User.findOne({ 
            $or: [
                { email: 'teacher@test.com' },
                { 'personal_info.first_name': 'Avatar' }
            ]
        });
        
        if (!user) {
            console.log('User not found');
            process.exit(0);
        }
        
        const teacher = await Teacher.findOne({ user_id: user._id });
        if (!teacher) {
            console.log('Teacher record not found for user:', user._id);
            process.exit(0);
        }
        
        console.log('Inspecting courses for Teacher:', teacher._id);
        const courses = await Course.find({ teacher_id: teacher._id });
        
        courses.forEach(c => {
            console.log(`Course: ${c.title}`);
            console.log(`- ID: ${c._id}`);
            console.log(`- teacher_id: ${c.teacher_id}`);
            console.log(`- class_subject_id: ${c.class_subject_id}`);
            console.log('---');
        });
        
        // Also check if there are courses with NULL teacher_id
        const nullTeacherCourses = await Course.find({ teacher_id: null });
        console.log('Courses with NULL teacher_id:', nullTeacherCourses.length);
        nullTeacherCourses.forEach(c => {
            console.log(`NullTCH Course: ${c.title} (${c._id})`);
        });

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

inspect();
