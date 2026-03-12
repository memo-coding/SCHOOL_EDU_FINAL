const mongoose = require('mongoose');
const User = require('./src/models/User');
require('dotenv').config();

const checkRoles = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const users = await User.find({}, 'username role');
        console.log('All Users and Roles:');
        users.forEach(u => console.log(`${u.username}: ${u.role}`));
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

checkRoles();
