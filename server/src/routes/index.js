const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const studentRoutes = require('./studentRoutes');
const teacherRoutes = require('./teacherRoutes');
const classRoutes = require('./classRoutes');
const subjectRoutes = require('./subjectRoutes');
const classSubjectRoutes = require('./classSubjectRoutes');
const feeRoutes = require('./feeRoutes');
const absenceRoutes = require('./absenceRoutes');
const userRoutes = require('./userRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const scheduleRoutes = require('./scheduleRoutes');
const notificationRoutes = require('./notificationRoutes');
const chatRoutes = require('./chat');
const courseRoutes = require('./courses');
const examRoutes = require('./exams');
const materialRoutes = require('./materials');
const staffRoutes = require('./staffRoutes');
const homeworkRoutes = require('./homeworkRoutes');
const certificateRoutes = require('./certificateRoutes');
const liveRoutes = require('./liveRoutes');
const downloadRoutes = require('./downloadRoutes');
const departmentRoutes = require('./departmentRoutes');
const jobTitleRoutes = require('./jobTitleRoutes');
const studentExpenseRoutes = require('./studentExpenseRoutes');
const subscriptionRoutes = require('./subscriptionRoutes');
const paymentRoutes = require('./paymentRoutes');
const messageRoutes = require('./messageRoutes');
const landingPageRoutes = require('./landingPageRoutes');

const { standaloneRouter: videoCommentStandaloneRouter } = require('./videoCommentRoutes');

const paymobRoutes = require('./paymobRoutes');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/students', studentRoutes);
router.use('/teachers', teacherRoutes);
router.use('/classes', classRoutes);
router.use('/subjects', subjectRoutes);
router.use('/class-subjects', classSubjectRoutes);
router.use('/fees', feeRoutes);
router.use('/finance', require('./financeRoutes'));
router.use('/absences', absenceRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/schedules', scheduleRoutes);
router.use('/notifications', notificationRoutes);
router.use('/chat', chatRoutes);
router.use('/courses', courseRoutes);
router.use('/exams', examRoutes);
router.use('/materials', materialRoutes);
router.use('/staff', staffRoutes);
router.use('/homework', homeworkRoutes);
router.use('/certificates', certificateRoutes);
router.use('/live', liveRoutes);
router.use('/comments', videoCommentStandaloneRouter);
router.use('/payments/paymob', paymobRoutes);
router.use('/download', downloadRoutes);
router.use('/departments', departmentRoutes);
router.use('/job-titles', jobTitleRoutes);

router.use('/attendance', require('./attendanceRoutes'));
router.use('/products', require('./productRoutes'));
router.use('/organizations', require('./organizationRoutes'));
router.use('/student-expenses', studentExpenseRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/payments', paymentRoutes);
router.use('/messages', messageRoutes);
router.use('/landing-page', landingPageRoutes);

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is running',
    data: {
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    }
  });
});



module.exports = router;
