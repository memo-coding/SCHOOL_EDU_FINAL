/**
 * Scheduled Tasks Utility
 * Runs periodic maintenance jobs like homework archival
 */

const Class = require('../models/Class');
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const Setting = require('../models/Setting');
const { Homework, HomeworkSubmission } = require('../models');

// Run homework archival every 24 hours (86400000 ms)
const ARCHIVAL_INTERVAL = 24 * 60 * 60 * 1000;

/**
 * Archive old homework and clean up submission files
 * Runs automatically on server start and every 24 hours
 */
const runHomeworkArchival = async () => {
    try {
        console.log('[Scheduler] Running homework archival...');

        // Archive homework older than 3 months
        const archiveResult = await Homework.archiveOld();
        console.log(`[Scheduler] Archived ${archiveResult.modifiedCount} homework assignments`);

        // Clean up old submission files
        const cleanedCount = await HomeworkSubmission.cleanOldFiles();
        console.log(`[Scheduler] Cleaned files from ${cleanedCount} old submissions`);

        return {
            archived: archiveResult.modifiedCount,
            cleaned: cleanedCount
        };
    } catch (error) {
        console.error('[Scheduler] Homework archival failed:', error.message);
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
        console.log('[Scheduler] Checking for monthly fee generation...');

        const resetDaySetting = await Setting.findOne({ key: 'monthly_fee_reset_day' });
        const resetDay = resetDaySetting ? parseInt(resetDaySetting.value) : 1; // Default to 1st of month

        const today = new Date();
        if (today.getDate() !== resetDay) {
            console.log(`[Scheduler] Not fee generation day (Today: ${today.getDate()}, Reset Day: ${resetDay})`);
            return;
        }

        const currentMonth = today.toLocaleString('default', { month: 'long' });
        const currentYear = today.getFullYear();
        const academicYear = '2023-2024'; // TODO: Get from active semester/year setting or dynamic calculation

        // Get active students with 'monthly' payment method
        const students = await Student.find({
            academic_status: 'active',
            class_id: { $ne: null },
            payment_method: 'monthly'
        }).populate('class_id');

        let feesCreated = 0;

        for (const student of students) {
            if (!student.class_id) continue;

            // Check if fee already exists for this month (avoid duplicates)
            const existingFee = await Fee.findOne({
                student_id: student._id,
                fee_type: 'tuition',
                description: { $regex: new RegExp(`${currentMonth} ${currentYear}`, 'i') }
            });

            if (existingFee) continue;

            const amount = student.class_id.monthly_tuition_fee || 0;
            const description = `Monthly Tuition - ${currentMonth} ${currentYear}`;

            if (amount > 0) {
                const dueDate = new Date(today);
                dueDate.setDate(dueDate.getDate() + 7); // Due in 7 days

                await Fee.create({
                    student_id: student._id,
                    academic_year: academicYear,
                    term: 'first',
                    fee_type: 'tuition',
                    amount: amount,
                    due_date: dueDate,
                    description: description,
                    created_by: '111111111111111111111111' // System ID
                });

                // Update student status to pending if they were paid
                if (student.fee_status === 'paid') {
                    student.fee_status = 'pending';
                    await student.save();
                }

                feesCreated++;
            }
        }

        console.log(`[Scheduler] Generated ${feesCreated} fees`);
        return { feesCreated };

    } catch (error) {
        console.error('[Scheduler] Monthly fee generation failed:', error.message);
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

    console.log('[Scheduler] Scheduled tasks initialized');
};

module.exports = {
    initScheduledTasks,
    runHomeworkArchival,
    runMonthlyFeeGeneration
};
