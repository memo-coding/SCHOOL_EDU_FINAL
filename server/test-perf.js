const mongoose = require('mongoose');
const { Product, Notification, Shift, User, Student, Teacher, Absence, ActivityLog, Class, Fee, Attendance } = require('./src/models');
const connectDB = require('./src/config/database');

async function testPerformance() {
    await connectDB();
    
    // warm up connection
    await User.findOne();
    
    console.log('Running single query test...');
    let start = Date.now();
    await Product.countDocuments();
    console.log(`Single query took ${Date.now() - start}ms`);

    console.log('Running concurrent queries test...');
    
    start = Date.now();
    
    const wrap = (name, p) => p.then(() => console.log(`${name} done in ${Date.now() - start}ms`));

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const orgMatch = {}; // mock

    await Promise.all([
        wrap('productsCount', Product.countDocuments(orgMatch)),
        wrap('notificationsCount', Notification.countDocuments()),
        wrap('shiftsAgg', Shift.aggregate([ { $match: { createdAt: { $gte: thirtyDaysAgo } } } ])),
        wrap('recentLogsFind', ActivityLog.find().limit(5)),
        wrap('absencesAgg', Absence.aggregate([{ $limit: 3 }])),
        wrap('classCapacity', Class.find().limit(5)),
        wrap('recentStudents', Student.find().limit(3)),
        wrap('feesAgg', Fee.aggregate([ { $group: { _id: '$status', totalAmount: { $sum: '$amount' } } } ])),
        wrap('attendanceToday', Attendance.countDocuments()),
        wrap('teachersCount', Teacher.countDocuments())
    ]);

    console.log(`Concurrent queries took ${Date.now() - start}ms`);
    process.exit(0);
}

testPerformance().catch(console.error);
