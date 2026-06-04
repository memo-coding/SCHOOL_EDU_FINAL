const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./src/models/User');
const Organization = require('./src/models/Organization');

async function updateUsers() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/schoolmanager');
        console.log('Connected to MongoDB');

        const org = await Organization.findOne({ name: 'Test School' });
        if (!org) {
            console.error('Organization "Test School" not found');
            process.exit(1);
        }
        console.log(`Target Organization: ${org.name} (${org._id})`);

        const result = await User.updateMany(
            { org_id: { $exists: false } },
            { $set: { org_id: org._id } }
        );

        console.log(`Updated ${result.modifiedCount} users without org_id`);

        // Also update users where org_id is null or explicitly undefined (if any)
        const resultNull = await User.updateMany(
            { org_id: null },
            { $set: { org_id: org._id } }
        );
        console.log(`Updated ${resultNull.modifiedCount} users with null org_id`);

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

updateUsers();
