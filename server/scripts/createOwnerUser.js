// Script to create a system owner user with a specific email
// Run this script from the server directory with `node scripts/createOwnerUser.js`

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../src/models/User');

(async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_LOCAL_URI || 'mongodb://127.0.0.1:27017/schoolmanager';
        console.log(`Connecting to MongoDB at ${mongoUri}...`);

        await mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS: 5000
        });
        console.log('Successfully connected to MongoDB');

        // The user provided mohammdrefaat265@@gmail.com, but it might be a typo for mohammdrefaat265@gmail.com
        const targetEmail = 'mohammdrefaat265@gmail.com';
        const requestedEmail = 'mohammdrefaat265@@gmail.com';

        let user = await User.findOne({
            $or: [{ email: targetEmail }, { email: requestedEmail }]
        });

        if (user) {
            console.log(`User already exists with email: ${user.email} (ID: ${user._id})`);
            console.log(`Updating role to system_owner and fixing email...`);
            user.role = 'system_owner';
            user.email = targetEmail; // Fix any typo
            // We use markModified just in case role is not normally updated
            user.markModified('role');
            user.markModified('email');
            await user.save();
            console.log('User updated successfully.');
        } else {
            console.log(`Creating new system owner user with email: ${targetEmail}`);
            user = await User.create({
                email: targetEmail,
                username: 'system_owner_' + Math.floor(Math.random() * 1000),
                password: 'OwnerPassword123!', // User should change this
                role: 'system_owner',
                personal_info: {
                    first_name: 'System',
                    last_name: 'Owner'
                },
                is_active: true
            });
            console.log('System owner user created successfully with ID:', user._id);
        }

        console.log('Done.');
        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        if (err.stack) console.error(err.stack);
        process.exit(1);
    }
})();
