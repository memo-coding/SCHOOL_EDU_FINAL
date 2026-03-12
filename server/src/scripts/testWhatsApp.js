require('dotenv').config();
const mongoose = require('mongoose');

// Register models
require('../models');

// Mock Setting.findOne to avoid hanging on DB connection
const Setting = mongoose.model('Setting');
Setting.findOne = async () => null;

const {
    sendAbsenceAlert,
    sendExamResultAlert,
    sendFeePaymentAlert,
    sendFeeCreationAlert,
    sendHomeworkAlert,
    sendHomeworkGradedAlert
} = require('../utils/whatsapp');

/**
 * Test script for WhatsApp Alerts (Fixed to avoid hanging)
 */
const testAlerts = async () => {
    const studentName = "أحمد محمد";
    const parentPhone = "+20123456789";
    const subject = "اللغة العربية";
    const date = new Date().toLocaleDateString('ar-EG');

    console.log("--- Starting WhatsApp Alert Tests ---\n");

    // All these should now hit the [WHATSAPP MOCK] since we return null for Setting
    // and presumably don't have WHATSAPP_TOKEN/PHONE_ID in .env

    console.log("Testing Absence Alert...");
    await sendAbsenceAlert(parentPhone, studentName, date);

    console.log("\nTesting Exam Result Alert...");
    await sendExamResultAlert(parentPhone, studentName, "اختبار الشهر", 18, 20);

    console.log("\nTesting Fee Creation Alert...");
    await sendFeeCreationAlert(parentPhone, studentName, 1500, "مصاريف الترم الأول", date);

    console.log("\nTesting Fee Payment Alert...");
    await sendFeePaymentAlert(parentPhone, studentName, 1500, "مصاريف الترم الأول");

    console.log("\nTesting Homework Assignment Alert...");
    await sendHomeworkAlert(parentPhone, studentName, subject, "حل تدريبات النحو", date);

    console.log("\nTesting Homework Graded Alert...");
    await sendHomeworkGradedAlert(parentPhone, studentName, subject, "حل تدريبات النحو", 9, 10);

    console.log("\n--- All tests completed ---");
    process.exit(0);
};

testAlerts().catch(err => {
    console.error("Test failed:", err);
    process.exit(1);
});
