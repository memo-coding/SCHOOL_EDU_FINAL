const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./src/models/User');
const Organization = require('./src/models/Organization');

async function checkUsers() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/schoolmanager');
        console.log('Connected to MongoDB');

        const orgs = await Organization.find();
        console.log(`Total organizations: ${orgs.length}`);
        orgs.forEach(org => {
            console.log(`- Org: ${org.name} (${org._id})`);
        });

        const users = await User.find({}, 'username email role org_id');
        console.log(`\nTotal users in database: ${users.length}`);
        console.log('User list:');
        users.forEach(user => {
            console.log(`- ${user.username} (${user.email}) [${user.role}] OrgID: ${user.org_id}`);
        });

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

checkUsers();
