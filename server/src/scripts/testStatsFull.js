const mongoose = require('mongoose');
const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { User } = require('../models');

async function testStats() {
    console.log('--- Dashboard Stats Verification ---');
    try {
        // 1. Connect to DB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        // 2. Get a Super Admin for testing
        const admin = await User.findOne({ role: 'super_admin' });
        if (!admin) {
            console.error('No super_admin user found in database. Please seed data first.');
            process.exit(1);
        }
        console.log(`Found admin: ${admin.username}`);

        // 3. Generate Token
        const token = jwt.sign(
            { id: admin._id, role: admin.role, org_id: admin.org_id },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        // 4. Call API
        const baseUrl = `http://localhost:${process.env.PORT || 5001}/api/dashboard/stats`;
        console.log(`Calling API: ${baseUrl}`);

        const response = await axios.get(baseUrl, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (response.data.success) {
            console.log('SUCCESS: API returned successfully');
            const data = response.data.data;

            console.log('\nStats Summary:');
            console.log(`- Students: ${data.students.total} (${data.students.active} active)`);
            console.log(`- Teachers: ${data.teachers.total}`);
            console.log(`- Classes: ${data.classes.total}`);
            console.log(`- Products: ${data.products?.total ?? 'N/A'}`);
            console.log(`- Today's Attendance: ${data.attendance?.todayCount ?? 'N/A'}`);
            console.log(`- Financial Expected: ${data.financialHealth.totalExpected}`);
            console.log(`- Financial Collected: ${data.financialHealth.totalCollected}`);

            // Check for new fields
            if (data.products && data.attendance) {
                console.log('\nVERIFIED: New Product and Attendance fields are present.');
            } else {
                console.warn('\nWARNING: New fields might be missing.');
            }
        } else {
            console.error('FAILED: API returned success: false', response.data);
        }

    } catch (error) {
        console.error('ERROR during verification:');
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

testStats();
