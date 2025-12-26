const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { Absence } = require('./src/models');

dotenv.config();

const verifyLogic = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const monthsToShow = 6;
        const now = new Date();
        const stats = [];

        console.log('Current Date:', now);

        for (let i = monthsToShow - 1; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const month = d.getMonth() + 1;
            const year = d.getFullYear();

            const startOfMonth = new Date(year, month - 1, 1);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59);

            console.log(`Checking range: ${startOfMonth.toISOString()} to ${endOfMonth.toISOString()}`);

            const count = await Absence.countDocuments({
                date: { $gte: startOfMonth, $lte: endOfMonth }
            });

            console.log(`Month: ${month}, Year: ${year}, Count: ${count}`);

            const monthNames = ["January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"];

            stats.push({
                month: monthNames[month - 1],
                absences: count
            });
        }

        console.log('Final Stats:', JSON.stringify(stats, null, 2));

        await mongoose.connection.close();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

verifyLogic();
