const mongoose = require('mongoose');
const { Class } = require('./src/models');
require('dotenv').config({ path: './.env' });

async function sync() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const classes = await Class.find({});
        console.log(`Found ${classes.length} classes to sync.`);

        for (const classDoc of classes) {
            process.stdout.write(`Syncing ${classDoc.class_name}... `);
            await classDoc.updateStudentCount();
            console.log('Done.');
        }

        console.log('Sync complete!');
    } catch (err) {
        console.error('Sync failed:', err);
    } finally {
        process.exit(0);
    }
}

sync();
