const mongoose = require('mongoose');
const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { User } = require('../models');

async function testAttendanceStats() {
    console.log('--- Attendance Stats Verification ---');
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const admin = await User.findOne({ role: 'super_admin' });
        if (!admin) {
            console.error('No super_admin user found');
            process.exit(1);
        }

        const token = jwt.sign(
            { id: admin._id, role: admin.role, org_id: admin.org_id },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        const baseUrl = `http://localhost:${process.env.PORT || 5001}/api/dashboard/attendance-stats`;
        const ranges = ['daily', 'weekly', 'monthly', 'yearly'];

        for (const range of ranges) {
            console.log(`Testing range: ${range}...`);
            const response = await axios.get(`${baseUrl}?range=${range}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.data.success) {
                console.log(`SUCCESS: ${range} stats fetched. Item count: ${response.data.data.length}`);
            } else {
                console.error(`FAILED: ${range} stats returned success: false`);
            }
        }

    } catch (error) {
        console.error('ERROR:');
        if (error.response) {
            console.error(`- Status: ${error.response.status}`);
            console.error(`- Data:`, error.response.data);
        } else {
            console.error(`- Message: ${error.message}`);
        }
    } finally {
        await mongoose.connection.close();
        process.exit(0);
    }
}

testAttendanceStats();
