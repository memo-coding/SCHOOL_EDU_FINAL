const mongoose = require('mongoose');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: '.env' });

async function run() {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne({ role: 'student' });
    if (!user) { process.exit(1); }
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    console.log(token);
    process.exit(0);
}
run();
