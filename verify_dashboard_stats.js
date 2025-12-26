require('dotenv').config();
const mongoose = require('mongoose');
const { getDashboardStats } = require('./src/controllers/dashboardController');
const connectDB = require('./src/config/database');

const mockRes = () => {
    const res = {};
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (data) => { res.body = data; return res; };
    return res;
};

async function verifyStats() {
    await connectDB();
    try {
        console.log('--- Verifying Dashboard Stats ---');

        const req = {}; // No params needed
        const res = mockRes();

        await getDashboardStats(req, res);

        console.log(`Status: ${res.statusCode}`);
        if (res.statusCode === 200 && res.body.success) {
            console.log('Success! Data:', JSON.stringify(res.body.data, null, 2));
        } else {
            console.error('Failed:', res.body);
        }

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}

verifyStats();
