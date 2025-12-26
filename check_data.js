const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { Absence } = require('./src/models');

dotenv.config();

const checkData = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const totalAbsences = await Absence.countDocuments();
        console.log('Total Absences:', totalAbsences);

        const recentAbsences = await Absence.find().limit(5).populate('student_id');
        console.log('Recent Absences:', JSON.stringify(recentAbsences, null, 2));

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

        const currentMonthAbsences = await Absence.countDocuments({
            date: { $gte: startOfMonth, $lte: endOfMonth }
        });
        console.log('Current Month Absences:', currentMonthAbsences);

        await mongoose.connection.close();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

checkData();
