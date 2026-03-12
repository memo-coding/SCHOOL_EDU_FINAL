const mongoose = require('mongoose');
require('dotenv').config();
const { Absence } = require('./src/models');

async function inspectAbsences() {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/schoolmanager');
        console.log('Connected to MongoDB');

        const absences = await Absence.find().limit(10).lean();
        console.log(`Found ${absences.length} absences`);

        absences.forEach((a, i) => {
            console.log(`\nAbsence ${i + 1}:`);
            console.log(`ID: ${a._id}`);
            console.log(`Date Field Type: ${typeof a.date}`);
            console.log(`Date Value: ${a.date}`);
            console.log(`Date ISO: ${a.date instanceof Date ? a.date.toISOString() : 'N/A'}`);
            console.log(`Status: ${a.status}`);
        });

        const now = new Date();
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(now.getDate() - 7);
        sevenDaysAgo.setHours(0, 0, 0, 0);
        console.log(`\nRange Check:`);
        console.log(`Now: ${now.toISOString()}`);
        console.log(`7 Days Ago: ${sevenDaysAgo.toISOString()}`);

        const recentAbsences = await Absence.find({
            date: { $gte: sevenDaysAgo }
        }).countDocuments();
        console.log(`Absences >= 7 days ago: ${recentAbsences}`);

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.connection.close();
    }
}

inspectAbsences();
