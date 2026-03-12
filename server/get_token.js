const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const { User } = require('./src/models');

async function getToken() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/schoolmanager');
        const user = await User.findOne({ role: 'super_admin' });
        if (!user) {
            console.log('No super_admin found');
            return;
        }
        const token = jwt.sign(
            { id: user._id, role: user.role, org_id: user.org_id },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        console.log(token);
    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.connection.close();
    }
}

getToken();
