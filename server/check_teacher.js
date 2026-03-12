const mongoose = require('mongoose');
require('dotenv').config();
const { User, Teacher, Organization } = require('./src/models');

async function checkTeacher() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const user = await User.findOne({ email: 'teacher@test.com' });
        console.log('User Found:', user ? 'Yes' : 'No');
        if (user) {
            console.log('User ID:', user._id);
            console.log('User Role:', user.role);
            console.log('User Org ID:', user.org_id);

            const teacher = await Teacher.findOne({ user_id: user._id });
            console.log('Teacher Profile Found:', teacher ? 'Yes' : 'No');
            if (teacher) {
                console.log('Teacher Data:', JSON.stringify(teacher, null, 2));
            }

            if (user.org_id) {
                const org = await Organization.findById(user.org_id);
                console.log('Organization Found:', org ? 'Yes' : 'No');
                if (org) {
                    console.log('Organization Name:', org.name);
                    console.log('Organization Slug:', org.slug);
                }
            }
        } else {
            console.log('No user found with email teacher@test.com');
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await mongoose.disconnect();
        console.log('Disconnected from MongoDB');
        process.exit(0);
    }
}

checkTeacher();

