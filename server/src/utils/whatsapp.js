const axios = require('axios');
const mongoose = require('mongoose');
const { decrypt } = require('./encryption');

/**
 * WhatsApp Utility for SchoolManager
 * Uses Meta Business API (v18.0+)
 */
const sendWhatsAppMessage = async (to, message) => {
    try {
        const Setting = mongoose.model('Setting');

        // Try fetching from DB first
        const [dbToken, dbPhoneId] = await Promise.all([
            Setting.findOne({ key: 'whatsapp_token' }),
            Setting.findOne({ key: 'whatsapp_phone_id' })
        ]);

        const token = dbToken ? decrypt(dbToken.value) : process.env.WHATSAPP_TOKEN;
        const phoneId = dbPhoneId ? dbPhoneId.value : process.env.WHATSAPP_PHONE_ID;

        // If no credentials, log to console (Mock)
        if (!token || !phoneId) {
            console.log(`[WHATSAPP MOCK] To: ${to} | Msg: ${message}`);
            return { success: true, mock: true };
        }

        const url = `https://graph.facebook.com/v18.0/${phoneId}/messages`;

        const data = {
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: to.startsWith('+') ? to.substring(1) : to, // Remove + if exists
            type: "text",
            text: {
                preview_url: false,
                body: message
            }
        };

        const response = await axios.post(url, data, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log(`[WHATSAPP SUCCESS] Sent to ${to}`);
        return { success: true, data: response.data };
    } catch (error) {
        console.error(`[WHATSAPP ERROR] Failed to send to ${to}:`, error.response?.data || error.message);
        return { success: false, error: error.message };
    }
};

/**
 * Send Absence Alert
 */
const sendAbsenceAlert = async (parentPhone, studentName, date) => {
    const message = `تنبيه من مدرسة SchoolManager: نود إحاطتكم بأن الطالب ${studentName} مسجل غياب اليوم بتاريخ ${date}. يرجى التواصل معنا للاستفسار.`;
    return await sendWhatsAppMessage(parentPhone, message);
};

/**
 * Send Exam Result Alert
 */
const sendExamResultAlert = async (parentPhone, studentName, examTitle, score, total) => {
    const percentage = Math.round((score / total) * 100);
    const message = `نتائج مدرسة SchoolManager: حصل الطالب ${studentName} على درجة ${score} من ${total} بنسبة (${percentage}%) في امتحان "${examTitle}". نتمنى له التوفيق دوماً.`;
    return await sendWhatsAppMessage(parentPhone, message);
};

/**
 * Send Fee Payment Alert
 */
const sendFeePaymentAlert = async (parentPhone, studentName, amount, feeType) => {
    const message = `تأكيد استلام من مدرسة SchoolManager: تم استلام مبلغ ${amount} ج.م لـ ${feeType} للطالب ${studentName}. شكراً لكم.`;
    return await sendWhatsAppMessage(parentPhone, message);
};

/**
 * Send Fee Creation Alert
 */
const sendFeeCreationAlert = async (parentPhone, studentName, amount, feeType, dueDate) => {
    const message = `تنبيه مصاريف من مدرسة SchoolManager: تم تسجيل ${feeType} بقيمة ${amount} ج.م للطالب ${studentName}. موعد الاستحقاق: ${dueDate}.`;
    return await sendWhatsAppMessage(parentPhone, message);
};

/**
 * Send Homework Alert
 */
const sendHomeworkAlert = async (toPhone, studentName, subjectName, title, dueDate) => {
    const message = `واجب جديد من مدرسة SchoolManager: تم إضافة واجب جديد في مادة ${subjectName} بعنوان "${title}". آخر موعد للتسليم: ${dueDate}. بالتوفيق يا ${studentName}.`;
    return await sendWhatsAppMessage(toPhone, message);
};

/**
 * Send Homework Graded Alert
 */
const sendHomeworkGradedAlert = async (toPhone, studentName, subjectName, title, grade, maxPoints) => {
    const message = `تنبيه درجات من مدرسة SchoolManager: تم تصحيح الواجب "${title}" في مادة ${subjectName}. حصل ${studentName} على ${grade}/${maxPoints}.`;
    return await sendWhatsAppMessage(toPhone, message);
};

module.exports = {
    sendWhatsAppMessage,
    sendAbsenceAlert,
    sendExamResultAlert,
    sendFeePaymentAlert,
    sendFeeCreationAlert,
    sendHomeworkAlert,
    sendHomeworkGradedAlert
};
