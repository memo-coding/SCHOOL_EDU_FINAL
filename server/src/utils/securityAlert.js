const sendEmail = require('./sendEmail');
const logger = require('./logger');
const mongoose = require('mongoose');
const { getIO } = require('../socket');

const sendSecurityAlert = async (type, details) => {
    try {
        const User = mongoose.model('User');
        const Notification = mongoose.model('Notification');

        // 1. Get recipients (Super Admins & Admins)
        const admins = await User.find({
            role: { $in: ['super_admin', 'admin'] },
            is_active: true
        }).select('email _id');

        const recipientEmails = new Set();
        const recipientIds = [];

        admins.forEach(admin => {
            recipientEmails.add(admin.email);
            recipientIds.push(admin._id);
        });

        // 2. Add fallback from .env
        if (process.env.ADMIN_EMAIL) {
            recipientEmails.add(process.env.ADMIN_EMAIL);
        }

        if (recipientEmails.size === 0 && recipientIds.length === 0) {
            logger.warn(`Security alert triggered (${type}), but no recipients found`);
            return;
        }

        const subject = `🚨 Security Alert: ${type} Detected !`;
        const message = `
            Security Alert Details:
            ----------------------
            Type: ${type}
            Target: ${details.target || 'N/A'}
            IP Address: ${details.ip}
            User ID: ${details.userId || 'Guest'}
            Timestamp: ${new Date().toLocaleString()}
            
            Action taken: User/IP has been temporarily blocked by Rate Limiting.
        `;

        // 3. Send Email Notifications
        if (process.env.SMTP_HOST) {
            for (const email of recipientEmails) {
                sendEmail({
                    email: email,
                    subject: subject,
                    message: message
                }).catch(err => logger.error(`Email fail: ${err.message}`));
            }
        }

        // 4. Create In-App Notifications & Real-time Alerts
        const io = getIO();
        for (const adminId of recipientIds) {
            // Create DB record
            const notification = await Notification.create({
                recipient: adminId,
                sender: adminId, // System alert, using self as sender or could use a system ID
                titleEn: `Security Alert: ${type}`,
                titleAr: `تنبيه أمني: ${type}`,
                messageEn: `A ${type} was detected from IP ${details.ip}.`,
                messageAr: `تم اكتشاف ${type} من عنوان IP ${details.ip}.`,
                type: 'error'
            });

            // Emit real-time socket event
            if (io) {
                io.to(`user_${adminId.toString()}`).emit('new_notification', notification);
            }
        }

        logger.info(`Security alert processed for ${type}. Emails initiated and ${recipientIds.length} dash notifications created.`);
    } catch (err) {
        logger.error(`Failed to process security alert: ${err.message}`);
    }
};

module.exports = { sendSecurityAlert };
