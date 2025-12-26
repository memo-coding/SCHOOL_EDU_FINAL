require('dotenv').config();
const mongoose = require('mongoose');
const { getStudentDetails } = require('./src/controllers/studentController');
const { Student } = require('./src/models');
const connectDB = require('./src/config/database');

const mockReq = (params = {}) => ({ params, query: {} });
const mockRes = () => {
    const res = {};
    res.status = (code) => {
        res.statusCode = code;
        return res;
    };
    res.json = (data) => {
        res.body = data;
        console.log('Response Body:', JSON.stringify(data, null, 2));
        return res;
    };
    return res;
};

async function debugStudentDetails() {
    await connectDB();
    try {
        const students = await Student.find({}, '_id student_code');
        console.log(`Found ${students.length} students. Checking all...`);

        for (const student of students) {
            const req = mockReq({ id: student._id });
            const res = mockRes();

            try {
                // Suppress giant logs for success, only log errors
                const originalLog = console.log;
                console.log = () => { }; // Silence success logs

                await getStudentDetails(req, res);

                console.log = originalLog; // Restore

                if (res.statusCode !== 200) {
                    console.error(`!!! FAILED for ${student.student_code} (${student._id}) status ${res.statusCode}`);
                } else {
                    // console.log(`OK: ${student.student_code}`);
                }
            } catch (error) {
                console.error(`!!! CRASHED for ${student.student_code} (${student._id})`);
                console.error(error);
            }
        }
        console.log('Finished checking all students.');

    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.connection.close();
    }
}

debugStudentDetails();
