/**
 * Scheduled Tasks Utility
 * Runs periodic maintenance jobs like homework archival
 */

const Class = require('../models/Class');
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const Setting = require('../models/Setting');
const User = require('../models/User');
const { Homework, HomeworkSubmission } = require('../models');
const logger = require('../utils/logger');
const { ROLES } = require('../config/constants');

// Run homework archival every 24 hours (86400000 ms)
const ARCHIVAL_INTERVAL = 24 * 60 * 60 * 1000;

/**
 * Archive old homework and clean up submission files
 * Runs automatically on server start and every 24 hours
 */
const runHomeworkArchival = async () => {
    try {
        logger.info('[Scheduler] Running homework archival...');
        const archiveResult = await Homework.archiveOld();
        logger.info(`[Scheduler] Archived ${archiveResult.modifiedCount} homework assignments`);
        const cleanedCount = await HomeworkSubmission.cleanOldFiles();
        logger.info(`[Scheduler] Cleaned files from ${cleanedCount} old submissions`);

        return {
            archived: archiveResult.modifiedCount,
            cleaned: cleanedCount
        };
    } catch (error) {
        logger.error('[Scheduler] Homework archival failed:', error.message);
        return { error: error.message };
    }
};

const Schedule = require('../models/Schedule');

/**
 * Generate monthly fees for active students
 * Runs daily to check if it's the reset day
 */
const runMonthlyFeeGeneration = async () => {
    try {
        logger.info('[Scheduler] Checking for monthly fee generation...');
        const resetDaySetting = await Setting.findOne({ key: 'monthly_fee_reset_day' });
        const resetDay = parseInt(resetDaySetting ? resetDaySetting.value : '1', 10) || 1;
        const today = new Date();
        if (today.getDate() !== resetDay) {
            logger.info(`[Scheduler] Not fee generation day (Today: ${today.getDate()}, Reset Day: ${resetDay})`);
            return;
        }
        const currentMonth = today.toLocaleString('default', { month: 'long' });
        const month = today.getMonth() + 1;
        const currentYear = today.getFullYear();
        const academicYear = month >= 9 ? `${currentYear}-${currentYear + 1}` : `${currentYear - 1}-${currentYear}`;
        const term = month >= 9 && month <= 12 ? 'first' : month >= 1 && month <= 4 ? 'second' : 'third';
        const students = await Student.find({
            academic_status: 'active',
            class_id: { $ne: null },
            payment_method: 'monthly'
        }).populate('class_id');
        const systemUser = await User.findOne({ role: ROLES.SUPER_ADMIN }).lean();
        const createdBy = systemUser ? systemUser._id : '000000000000000000000000';
        const feeOps = [];
        const studentsToUpdate = [];
        for (const student of students) {
            if (!student.class_id) continue;
            const existingFee = await Fee.findOne({
                student_id: student._id,
                fee_type: 'tuition',
                description: { $regex: new RegExp(`${currentMonth} ${currentYear}`, 'i') }
            });
            if (existingFee) continue;
            const amount = student.class_id.monthly_tuition_fee || 0;
            if (amount > 0) {
                const dueDate = new Date(today);
                dueDate.setDate(dueDate.getDate() + 7);
                feeOps.push({
                    insertOne: {
                        document: {
                            student_id: student._id,
                            academic_year: academicYear,
                            term,
                            fee_type: 'tuition',
                            amount,
                            due_date: dueDate,
                            description: `Monthly Tuition - ${currentMonth} ${currentYear}`,
                            created_by: createdBy
                        }
                    }
                });
                if (student.fee_status === 'paid') {
                    studentsToUpdate.push(student._id);
                }
            }
        }
        let feesCreated = 0;
        if (feeOps.length > 0) {
            const result = await Fee.bulkWrite(feeOps);
            feesCreated = result.insertedCount;
        }
        if (studentsToUpdate.length > 0) {
            await Student.updateMany(
                { _id: { $in: studentsToUpdate } },
                { fee_status: 'pending' }
            );
        }
        logger.info(`[Scheduler] Generated ${feesCreated} fees`);
        return { feesCreated };

    } catch (error) {
        logger.error('[Scheduler] Monthly fee generation failed:', error.message);
        return { error: error.message };
    }
};

/**
 * Initialize scheduled tasks
 * Call this after database connection is established
 */
const initScheduledTasks = () => {
    // Run archival on server start
    setTimeout(async () => {
        await runHomeworkArchival();
        await runMonthlyFeeGeneration();
    }, 60000);

    // Schedule daily tasks
    setInterval(async () => {
        await runHomeworkArchival();
        await runMonthlyFeeGeneration();
    }, ARCHIVAL_INTERVAL); // Runs every 24h

    logger.info('[Scheduler] Scheduled tasks initialized');
};

module.exports = {
    initScheduledTasks,
    runHomeworkArchival,
    runMonthlyFeeGeneration
};
