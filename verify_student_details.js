require('dotenv').config();
const mongoose = require('mongoose');
const { Student } = require('./src/models');
const { getStudentDetails } = require('./src/controllers/studentController');
const connectDB = require('./src/config/database');

// Mock Req/Res
const mockReq = (params = {}, body = {}) => ({ params, body, query: {} });
const mockRes = () => {
    const res = {};
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (data) => { res.body = data; return res; };
    return res;
};

async function verifyDetails() {
    await connectDB();
    try {
        console.log('--- Verifying getStudentDetails API Fix ---');

        const student = await Student.findOne();
        if (!student) {
            console.log('No student found to test.');
            return;
        }

        console.log(`Testing with student: ${student.student_code} (${student._id})`);

        const req = mockReq({ id: student._id });
        const res = mockRes();

        // We need to bypass the middleware calls in the route and call controller directly.
        // But getStudentDetails is async, so we await it.
        await getStudentDetails(req, res);

        console.log(`Status: ${res.statusCode}`);

        if (res.body && res.body.data && res.body.data.subjects) {
            const subjects = res.body.data.subjects;
            console.log(`Subjects returned: ${subjects.length}`);

            if (subjects.length > 0) {
                console.log('Sample subject:', JSON.stringify(subjects[0], null, 2));
                console.log('SUCCESS: Subjects array is populated.');
            } else {
                console.log('WARNING: Subjects array is empty. (This might be valid if student has no subjects, but check if unexpected)');
            }
        } else {
            console.log('FAILURE: `data.subjects` is missing or undefined.');
            console.log('Response Body Keys:', Object.keys(res.body?.data || {}));
        }

    } catch (error) {
        console.error(error);
    } finally {
        await mongoose.connection.close();
    }
}

verifyDetails();
