const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

async function checkCourses() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/schoolmanager');
        console.log('Connected to MongoDB');

        // Define schemas manually if needed or require models
        // To be safe, let's just use mongoose.connection.db or define minimal schemas
        const Course = mongoose.model('Course', new mongoose.Schema({
            title: String,
            is_free: mongoose.Schema.Types.Mixed, // Use Mixed to see actual type in DB
            price: Number,
            paid_students: Array
        }));

        const courses = await Course.find({});
        console.log('Courses found:', courses.length);
        
        courses.forEach(c => {
            console.log(`- ID: ${c._id}`);
            console.log(`  Title: ${c.title}`);
            console.log(`  is_free: ${c.is_free} (type: ${typeof c.is_free})`);
            console.log(`  price: ${c.price}`);
            console.log(`  paid_students count: ${c.paid_students?.length || 0}`);
            console.log('---');
        });

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

checkCourses();
