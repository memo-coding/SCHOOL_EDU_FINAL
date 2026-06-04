const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, './server/.env') });
const User = require('./server/src/models/User');

(async () => {
    console.log('Script started');
    try {
        const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/schoolmanager';
        console.log(`Connecting to: ${mongoUri}`);

        const options = {
            serverSelectionTimeoutMS: 2000,
            family: 4
        };

        await mongoose.connect(mongoUri, options);
        console.log('Connected.');

        const users = await User.find({ role: 'super_admin' }, 'email username').lean();
        console.log('Super Admin(s) found:');
        console.log(JSON.stringify(users, null, 2));

        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
})();
