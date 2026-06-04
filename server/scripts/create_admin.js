const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const User = require('../src/models/User');

const createAdmin = async () => {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected.');

        const adminData = {
            username: 'schooladmin',
            email: 'schooladmin@example.com',
            password: 'AdminPassword123!',
            role: 'admin',
            personal_info: {
                first_name: 'School',
                last_name: 'Admin',
                phones: [{ number: '0000000000', type: 'work' }]
            }
        };

        const existingUser = await User.findOne({ username: adminData.username });
        if (existingUser) {
            console.log(`User ${adminData.username} already exists.`);
            process.exit(0);
        }

        console.log(`Creating admin user: ${adminData.username}...`);
        await User.create(adminData);
        console.log('Admin user created successfully!');

        if (process.env.NODE_ENV !== 'production') {
            console.log('\nCredentials:');
            console.log(`Username: ${adminData.username}`);
            console.log(`Password: ${adminData.password}`);
        }

        process.exit(0);
    } catch (error) {
        console.error('Error creating admin user:', error);
        process.exit(1);
    }
};

createAdmin();
