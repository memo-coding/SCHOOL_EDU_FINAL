const mongoose = require('mongoose');
require('dotenv').config();
const connectDB = require('../src/config/database');
const VideoComment = require('../src/models/VideoComment');

async function approveAll() {
    try {
        await connectDB();
        console.log('Connected to DB');

        const result = await VideoComment.updateMany(
            { status: 'pending' },
            { $set: { status: 'approved' } }
        );

        console.log(`Successfully approved ${result.modifiedCount} comments.`);

        process.exit(0);
    } catch (err) {
        console.error('Error approving comments:', err);
        process.exit(1);
    }
}

approveAll();
