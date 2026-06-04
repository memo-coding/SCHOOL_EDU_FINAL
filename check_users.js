const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, './server/.env') });
const User = require('./server/src/models/User');

(async () => {
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/schoolmanager';
        console.log(`Connecting to MongoDB at ${mongoUri}...`);

        const options = {
            maxPoolSize: 5,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 5000,
            family: 4
        };

        await mongoose.connect(mongoUri, options);
        console.log('Connected.');

        const allUsers = await User.find({}, 'email username role is_active').lean();
        console.log('Users in DB:');
        console.table(allUsers);

        const superAdmin = await User.findOne({ role: 'super_admin' }).lean();
        if (superAdmin) {
            console.log('Super Admin Details:');
            console.log(' - Email:', superAdmin.email);
            console.log(' - Username:', superAdmin.username);
            console.log(' - Role:', superAdmin.role);
            console.log(' - Active:', superAdmin.is_active);
        } else {
            console.log('No Super Admin found!');
        }

        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
})();
