import MockAdapter from "axios-mock-adapter";

export const setupMocks = (mock: MockAdapter) => {
    console.log("Setting up API mocks...");

    // Auth
    mock.onPost("/auth/login").reply(200, {
        success: true,
        data: {
            token: "mock-token-12345",
            user: {
                id: "1",
                name: "Admin User",
                email: "admin@school.com",
                role: "admin",
            },
        },
    });

    // Dashboard Stats
    mock.onGet("/dashboard/stats").reply(200, {
        success: true,
        data: {
            students: { total: 1250, active: 1180 },
            teachers: { total: 85 },
            classes: { total: 42 },
            users: { total: 1500 },
            fees: {
                totalRevenue: 250000,
                collected: 185000,
                pending: 65000,
                monthlyData: [
                    { name: "Sep", amount: 45000 },
                    { name: "Oct", amount: 52000 },
                    { name: "Nov", amount: 48000 },
                    { name: "Dec", amount: 61000 },
                    { name: "Jan", amount: 55000 },
                ],
            },
            classCapacity: [
                { name: "Grade 10-A", filled: 28, capacity: 30 },
                { name: "Grade 11-B", filled: 22, capacity: 25 },
                { name: "Grade 12-C", filled: 30, capacity: 30 },
            ],
            recentActivity: [
                { id: 1, type: "registration", message: "New student registered: John Doe", time: "2 hours ago" },
                { id: 2, type: "payment", message: "Fee payment received from Sarah Smith", time: "4 hours ago" },
                { id: 3, type: "grade", message: "Grades published for Mathematics Grade 10", time: "1 day ago" },
            ],
        },
    });

    // Students
    mock.onGet("/students").reply(200, {
        success: true,
        data: [
            { id: "1", name: "Ahmed Ali", email: "ahmed@example.com", grade: "10th", status: "active" },
            { id: "2", name: "Sara Hassan", email: "sara@example.com", grade: "11th", status: "active" },
            { id: "3", name: "Mohamed Omar", email: "mohamed@example.com", grade: "12th", status: "inactive" },
        ],
    });

    // Teachers
    mock.onGet("/teachers").reply(200, {
        success: true,
        data: [
            { id: "1", name: "Prof. Khalid", subject: "Math", email: "khalid@example.com" },
            { id: "2", name: "Ms. Layla", subject: "English", email: "layla@example.com" },
        ],
    });

    // Fallback for any other requests
    mock.onAny().passThrough();
};
