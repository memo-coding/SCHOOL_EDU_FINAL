const mongoose = require('mongoose');
require('dotenv').config();
const { ClassSubject } = require('./src/models');

async function checkStatus() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const subjects = await ClassSubject.find({});
        console.log(`Total subjects: ${subjects.length}`);

        const active = subjects.filter(s => s.status === 'active');
        const inactive = subjects.filter(s => s.status === 'inactive');
        const missing = subjects.filter(s => !s.status);

        console.log(`Active: ${active.length}`);
        console.log(`Inactive: ${inactive.length}`);
        console.log(`Missing status: ${missing.length}`);

        if (missing.length > 0) {
            console.log('Sample missing status:', missing[0]);
        }
    } catch (e) {
        console.error(e);
    } finally {
        await mongoose.connection.close();
    }
}

checkStatus();
