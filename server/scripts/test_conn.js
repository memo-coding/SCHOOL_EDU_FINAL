const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/schoolmanager';
console.log('Testing connection to:', uri);

const options = {
    serverSelectionTimeoutMS: 5000,
    family: 4,
};

mongoose.connect(uri, options)
    .then(() => {
        console.log('Successfully connected');
        process.exit(0);
    })
    .catch(err => {
        console.error('Connection error:', err);
        process.exit(1);
    });
