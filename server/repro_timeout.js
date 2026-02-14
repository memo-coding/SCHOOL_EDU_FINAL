const axios = require('axios');

async function checkDashboardStats() {
    const baseURL = 'http://127.0.0.1:5001/api';
    try {
        console.log('Logging in...');
        const loginRes = await axios.post(`${baseURL}/auth/login`, {
            email: 'superadmin@school.com',
            password: 'Admin@123'
        });
        const token = loginRes.data.data.token;
        console.log('Logged in. Token acquired.');

        console.log('Checking classes...');
        const classesRes = await axios.get(`${baseURL}/classes?limit=100`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log(`Classes: ${classesRes.data.data?.classes?.length || 0} found`);

        console.log('Checking subjects...');
        const subjectsRes = await axios.get(`${baseURL}/subjects?limit=100`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log(`Subjects: ${subjectsRes.data.data?.subjects?.length || 0} found`);

        console.log('Fetching dashboard stats...');
        const start = Date.now();
        const statsRes = await axios.get(`${baseURL}/dashboard/stats`, {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 30000
        });
        const end = Date.now();
        console.log(`Success! Dashboard stats response time: ${end - start}ms`);
    } catch (error) {
        console.error('Error:', error.message);
        if (error.response) {
            console.error('Response data:', JSON.stringify(error.response.data, null, 2));
        }
    }
}

checkDashboardStats();
