/**
 * Scheduled Tasks Utility
 * Runs periodic maintenance jobs like homework archival
 */

const Homework = require('../models/Homework');
const HomeworkSubmission = require('../models/HomeworkSubmission');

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

/**
 * Initialize scheduled tasks
 * Call this after database connection is established
 */
const initScheduledTasks = () => {
    // Run archival on server start (with 1 minute delay to ensure DB is ready)
    setTimeout(async () => {
        await runHomeworkArchival();
    }, 60000);

    // Schedule daily archival
    setInterval(async () => {
        await runHomeworkArchival();
    }, ARCHIVAL_INTERVAL);

    console.log('[Scheduler] Scheduled tasks initialized (homework archival: every 24h)');
};

module.exports = {
    initScheduledTasks,
    runHomeworkArchival
};
