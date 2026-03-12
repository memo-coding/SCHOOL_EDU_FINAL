const axios = require('axios');
const mongoose = require('mongoose');
const User = require('./server/src/models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: './server/.env' });

async function run() {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne({ role: 'super_admin' });
    if (!user) { console.log('no super admin'); process.exit(1); }
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    
    console.log('Fetching stats...');
    const start = Date.now();
    try {
        const res = await axios.get('http://127.0.0.1:5001/api/dashboard/stats', {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log(`Success in ${Date.now() - start}ms`, Object.keys(res.data.data));
    } catch(err) {
        console.error(`Error in ${Date.now() - start}ms:`, err.message);
    }
    process.exit(0);
}
run();
