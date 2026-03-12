const mongoose = require('mongoose');
require('dotenv').config();
const { Absence } = require('./src/models');

async function inspectAbsences() {
    const options = {
        maxPoolSize: 50,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        family: 4,
    };

    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/schoolmanager', options);
        console.log('Connected to MongoDB');

        const absences = await Absence.find().limit(5).lean();
        console.log(`Found ${absences.length} absences`);

        absences.forEach((a, i) => {
            console.log(`\nAbsence ${i + 1}:`);
            console.log(`ID: ${a._id}`);
            console.log(`Date Field Type: ${typeof a.date}`);
            console.log(`Date Value: ${a.date}`);
            console.log(`Date InstanceOf Date: ${a.date instanceof Date}`);
            console.log(`Status: ${a.status}`);
        });

        const now = new Date();
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(now.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0);
        console.log(`\nRange Check:`);
        console.log(`Now: ${now.toISOString()}`);
        console.log(`7 Days Ago: ${sevenDaysAgo.toISOString()}`);

        const recentAbsencesCount = await Absence.countDocuments({
            date: { $gte: sevenDaysAgo }
        });
        console.log(`Absences >= 7 days ago: ${recentAbsencesCount}`);

        const allCount = await Absence.countDocuments();
        console.log(`Total Absences in DB: ${allCount}`);

    } catch (err) {
        console.error('Error during inspection:', err);
    } finally {
        await mongoose.connection.close();
    }
}

inspectAbsences();
