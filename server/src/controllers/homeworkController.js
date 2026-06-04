const mongoose = require('mongoose');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const Homework = require('../models/Homework');
const HomeworkSubmission = require('../models/HomeworkSubmission');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const logger = require('../utils/logger');
const ClassSubject = require('../models/ClassSubject');
const { sendHomeworkAlert, sendHomeworkGradedAlert } = require('../utils/whatsapp');
const fs = require('fs').promises;
const path = require('path');

// @desc    Create new homework assignment
// @route   POST /api/homework
// @access  Teacher/Admin
const createHomework = asyncHandler(async (req, res) => {
    const { title, description, class_id, subject_id, due_date, max_points, allow_late_submission, late_penalty_percent, type } = req.body;

    let quiz_questions = [];
    if (type === 'quiz' && req.body.quiz_questions) {
        try {
            quiz_questions = typeof req.body.quiz_questions === 'string'
                ? JSON.parse(req.body.quiz_questions)
                : req.body.quiz_questions;
        } catch (e) {
            throw new AppError('Invalid quiz questions format', 400);
        }
    }

    // Get teacher ID from user
    let teacher_id = req.body.teacher_id;
    if (req.user.role === 'teacher') {
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacher) {
            throw new AppError('Teacher profile not found', 404);
        }
        teacher_id = teacher._id;
    }

    // Process attachments from uploaded files
    const attachments = [];
    if (req.files && req.files.length > 0) {
        for (const file of req.files) {
            attachments.push({
                filename: file.filename,
                original_name: file.originalname,
                file_path: `/uploads/homework/${file.filename}`,
                file_size: file.size,
                mime_type: file.mimetype
            });
        }
    }

    // Enforce class_subject_id
    const classSubject = await ClassSubject.findOne({
        class_id,
        subject_id,
        org_id: req.org_id,
        status: 'active'
    });

    if (!classSubject) {
        throw new AppError('No active class subject mapping found for the selected class and subject', 400);
    }

    const homework = await Homework.create({
        title,
        org_id: req.org_id,
        description,
        class_id,
        class_subject_id: classSubject._id,
        subject_id,
        teacher_id,
        due_date: new Date(due_date),
        max_points: type === 'quiz' ? quiz_questions.reduce((sum, q) => sum + (q.points || 0), 0) : (max_points || 100),
        attachments,
        type: type || 'assignment',
        quiz_questions,
        allow_late_submission: allow_late_submission === 'true' || allow_late_submission === true,
        late_penalty_percent: late_penalty_percent || 0
    });

    const populated = await Homework.findOne({ _id: homework._id, org_id: req.org_id })
        .populate('class_id', 'class_name grade section')
        .populate('subject_id', 'subject_name subject_code')
        .populate('teacher_id', 'user_id');

    // TRIGGER WHATSAPP ALERT (to all students in class)
    // Non-blocking bulk send
    (async () => {
        try {
            const students = await Student.find({
                class_id: homework.class_id,
                org_id: req.org_id,
                whatsapp_notification_phone: { $exists: true, $ne: '' }
            }).populate('user_id', 'personal_info');

            const dueDateFormatted = new Date(homework.due_date).toLocaleDateString('ar-EG');

            for (const student of students) {
                const studentName = `${student.user_id.personal_info.first_name} ${student.user_id.personal_info.last_name}`;
                sendHomeworkAlert(
                    student.whatsapp_notification_phone,
                    studentName,
                    populated.subject_id.subject_name,
                    homework.title,
                    dueDateFormatted
                ).catch(err => logger.error(`[WHATSAPP-ERROR] Failed to send homework alert to ${studentName}:`, err));
            }
        } catch (err) {
            logger.error('[WHATSAPP-ERROR] Failed to process bulk homework alerts:', err);
        }
    })();

    res.status(201).json({
        success: true,
        data: populated
    });
});

// @desc    Get all homework (filtered by role)
// @route   GET /api/homework
// @access  Private
const getHomework = asyncHandler(async (req, res) => {
    const { class_id, subject_id, status, page = 1, limit = 20 } = req.query;
    let filter = { org_id: req.org_id };

    // Role-based filtering
    if (req.user.role === 'student') {
        const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!student || !student.class_id) {
            return res.status(200).json({ success: true, data: [], pagination: {} });
        }
        filter.class_id = student.class_id;
        filter.status = 'active'; // Students only see active homework
    } else if (req.user.role === 'teacher') {
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (teacher) {
            filter.teacher_id = teacher._id;
        }
    }

    // Additional filters
    if (class_id) filter.class_id = class_id;
    if (subject_id) filter.subject_id = subject_id;
    if (status && req.user.role !== 'student') filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [homework, total] = await Promise.all([
        Homework.find(filter)
            .sort({ due_date: 1, createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .populate('class_id', 'class_name grade section')
            .populate('subject_id', 'subject_name subject_code')
            .populate('teacher_id', 'user_id'),
        Homework.countDocuments(filter)
    ]);

    // For students, add their submission status
    let result = homework;
    if (req.user.role === 'student') {
        const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id });
        const homeworkIds = homework.map(h => h._id);
        const submissions = await HomeworkSubmission.find({
            homework_id: { $in: homeworkIds },
            student_id: student._id,
            org_id: req.org_id
        });
        const submissionMap = new Map(submissions.map(s => [s.homework_id.toString(), s]));

        result = homework.map(h => ({
            ...h.toObject(),
            my_submission: submissionMap.get(h._id.toString()) || null
        }));
    }

    res.status(200).json({
        success: true,
        data: result,
        pagination: {
            current: parseInt(page),
            pages: Math.ceil(total / parseInt(limit)),
            total
        }
    });
});

// @desc    Get single homework with submissions (teacher) or own submission (student)
// @route   GET /api/homework/:id
// @access  Private
const getHomeworkById = asyncHandler(async (req, res) => {
    const homework = await Homework.findOne({ _id: req.params.id, org_id: req.org_id })
        .populate('class_id', 'class_name grade section')
        .populate('subject_id', 'subject_name subject_code')
        .populate('teacher_id', 'user_id');

    if (!homework) {
        throw new AppError('Homework not found', 404);
    }

    let responseData = homework.toObject();

    if (req.user.role === 'student') {
        const student = await Student.findOne({ user_id: req.user._id });
        if (!student || homework.class_id._id.toString() !== student.class_id?.toString()) {
            throw new AppError('Not authorized to view this homework', 403);
        }
        const submission = await HomeworkSubmission.findOne({
            homework_id: homework._id,
            student_id: student._id,
            org_id: req.org_id
        });
        responseData.my_submission = submission;
    } else if (req.user.role === 'teacher' || req.user.role === 'admin' || req.user.role === 'super_admin') {
        // Include all submissions for teachers/admins
        const submissions = await HomeworkSubmission.find({ homework_id: homework._id, org_id: req.org_id })
            .populate({
                path: 'student_id',
                populate: { path: 'user_id', select: 'personal_info email' }
            })
            .sort({ submitted_at: -1 });
        responseData.submissions = submissions;
        responseData.submission_count = submissions.length;
        responseData.graded_count = submissions.filter(s => s.status === 'graded').length;
    }

    res.status(200).json({
        success: true,
        data: responseData
    });
});

// @desc    Update homework
// @route   PUT /api/homework/:id
// @access  Teacher/Admin
const updateHomework = asyncHandler(async (req, res) => {
    let homework = await Homework.findOne({ _id: req.params.id, org_id: req.org_id });

    if (!homework) {
        throw new AppError('Homework not found', 404);
    }

    // Authorization check for teachers
    if (req.user.role === 'teacher') {
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacher || homework.teacher_id.toString() !== teacher._id.toString()) {
            throw new AppError('Not authorized to update this homework', 403);
        }
    }

    const { title, description, due_date, max_points, allow_late_submission, late_penalty_percent, status, type } = req.body;

    const updateData = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (due_date) updateData.due_date = new Date(due_date);
    if (type) updateData.type = type;

    if (req.body.quiz_questions) {
        try {
            updateData.quiz_questions = typeof req.body.quiz_questions === 'string'
                ? JSON.parse(req.body.quiz_questions)
                : req.body.quiz_questions;

            // Recalculate max_points for quizzes
            if (updateData.type === 'quiz' || (homework.type === 'quiz' && !type)) {
                updateData.max_points = updateData.quiz_questions.reduce((sum, q) => sum + (q.points || 0), 0);
            }
        } catch (e) {
            throw new AppError('Invalid quiz questions format', 400);
        }
    }

    if (max_points && homework.type !== 'quiz' && updateData.type !== 'quiz') updateData.max_points = max_points;
    if (allow_late_submission !== undefined) updateData.allow_late_submission = allow_late_submission === 'true' || allow_late_submission === true;
    if (late_penalty_percent !== undefined) updateData.late_penalty_percent = late_penalty_percent;
    if (status) updateData.status = status;

    // Handle new file attachments
    if (req.files && req.files.length > 0) {
        const newAttachments = req.files.map(file => ({
            filename: file.filename,
            original_name: file.originalname,
            file_path: `/uploads/homework/${file.filename}`,
            file_size: file.size,
            mime_type: file.mimetype
        }));
        updateData.$push = { attachments: { $each: newAttachments } };
    }

    homework = await Homework.findOneAndUpdate({ _id: req.params.id, org_id: req.org_id }, updateData, { new: true, runValidators: true })
        .populate('class_id', 'class_name grade section')
        .populate('subject_id', 'subject_name subject_code')
        .populate('teacher_id', 'user_id');

    res.status(200).json({
        success: true,
        data: homework
    });
});

// @desc    Delete homework
// @route   DELETE /api/homework/:id
// @access  Teacher/Admin
const deleteHomework = asyncHandler(async (req, res) => {
    const homework = await Homework.findOne({ _id: req.params.id, org_id: req.org_id });

    if (!homework) {
        throw new AppError('Homework not found', 404);
    }

    // Authorization
    if (req.user.role === 'teacher') {
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacher || homework.teacher_id.toString() !== teacher._id.toString()) {
            throw new AppError('Not authorized to delete this homework', 403);
        }
    }

    // Delete associated files
    const uploadDir = path.join(__dirname, '../../public');
    for (const attachment of homework.attachments) {
        try {
            await fs.unlink(path.join(uploadDir, attachment.file_path));
        } catch (err) {
            logger.error(`[Homework] Failed to delete attachment: ${attachment.file_path}`);
        }
    }

    // Delete all submissions and their files
    const submissions = await HomeworkSubmission.find({ homework_id: homework._id, org_id: req.org_id });
    for (const submission of submissions) {
        for (const file of submission.files) {
            try {
                await fs.unlink(path.join(uploadDir, file.file_path));
            } catch (err) {
                logger.error(`[Homework] Failed to delete submission file: ${file.file_path}`);
            }
        }
    }
    await HomeworkSubmission.deleteMany({ homework_id: homework._id, org_id: req.org_id });

    await homework.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Homework and all submissions deleted successfully'
    });
});

// @desc    Submit homework (student)
// @route   POST /api/homework/:id/submit
// @access  Student
const submitHomework = asyncHandler(async (req, res) => {
    const homework = await Homework.findOne({ _id: req.params.id, org_id: req.org_id });

    if (!homework) {
        throw new AppError('Homework not found', 404);
    }

    if (homework.status !== 'active') {
        throw new AppError('This homework is no longer accepting submissions', 400);
    }

    const student = await Student.findOne({ user_id: req.user._id });
    if (!student) {
        throw new AppError('Student profile not found', 404);
    }

    // Check if student is in the right class
    if (homework.class_id.toString() !== student.class_id?.toString()) {
        throw new AppError('You are not enrolled in this class', 403);
    }

    // Check deadline
    const now = new Date();
    const isLate = now > homework.due_date;
    if (isLate && !homework.allow_late_submission) {
        throw new AppError('Deadline has passed and late submissions are not allowed', 400);
    }

    // Check if already submitted
    const existingSubmission = await HomeworkSubmission.findOne({
        homework_id: homework._id,
        student_id: student._id,
        org_id: req.org_id
    });

    // Process files
    const files = [];
    if (req.files && req.files.length > 0) {
        for (const file of req.files) {
            files.push({
                filename: file.filename,
                original_name: file.originalname,
                file_path: `/uploads/homework/submissions/${file.filename}`,
                file_size: file.size,
                mime_type: file.mimetype
            });
        }
    }

    if (files.length === 0 && !req.body.comment && homework.type !== 'quiz') {
        throw new AppError('Please upload files or add a comment', 400);
    }

    let quiz_answers = [];
    let calculatedGrade = undefined;

    if (homework.type === 'quiz' && req.body.quiz_answers) {
        try {
            quiz_answers = typeof req.body.quiz_answers === 'string'
                ? JSON.parse(req.body.quiz_answers)
                : req.body.quiz_answers;

            // Auto-grading logic
            calculatedGrade = 0;
            homework.quiz_questions.forEach((question) => {
                const answer = quiz_answers.find(a => a.question_id.toString() === question._id.toString());
                if (answer && answer.selected_option === question.correctOption) {
                    calculatedGrade += question.points || 0;
                }
            });
        } catch (e) {
            throw new AppError('Invalid quiz answers format', 400);
        }
    }

    let submission;
    if (existingSubmission) {
        // Update existing submission (resubmission)
        existingSubmission.files = [...existingSubmission.files, ...files];
        existingSubmission.comment = req.body.comment || existingSubmission.comment;
        existingSubmission.quiz_answers = quiz_answers.length > 0 ? quiz_answers : existingSubmission.quiz_answers;
        existingSubmission.submitted_at = now;
        existingSubmission.status = isLate ? 'late' : 'resubmitted';

        if (homework.type === 'quiz' && calculatedGrade !== undefined) {
            existingSubmission.grade = calculatedGrade;
            existingSubmission.status = 'graded'; // Auto-grade quizzes
        } else {
            existingSubmission.grade = undefined; // Reset grade on resubmission for regular assignments
        }

        existingSubmission.feedback = undefined;
        submission = await existingSubmission.save();
    } else {
        submission = await HomeworkSubmission.create({
            homework_id: homework._id,
            student_id: student._id,
            org_id: req.org_id,
            files,
            comment: req.body.comment,
            quiz_answers,
            grade: calculatedGrade,
            submitted_at: now,
            status: (homework.type === 'quiz' && calculatedGrade !== undefined) ? 'graded' : (isLate ? 'late' : 'pending')
        });
    }

    res.status(201).json({
        success: true,
        data: submission
    });
});

// @desc    Grade submission
// @route   PUT /api/homework/:id/submissions/:subId/grade
// @access  Teacher/Admin
const gradeSubmission = asyncHandler(async (req, res) => {
    const { grade, feedback } = req.body;
    const homework = await Homework.findOne({ _id: req.params.id, org_id: req.org_id });

    if (!homework) {
        throw new AppError('Homework not found', 404);
    }

    // Authorization for teachers
    if (req.user.role === 'teacher') {
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacher || homework.teacher_id.toString() !== teacher._id.toString()) {
            throw new AppError('Not authorized to grade this homework', 403);
        }
    }

    const submission = await HomeworkSubmission.findOne({ _id: req.params.subId, org_id: req.org_id });

    if (!submission || submission.homework_id.toString() !== homework._id.toString()) {
        throw new AppError('Submission not found', 404);
    }

    // Validate grade
    if (grade !== undefined) {
        if (grade < 0 || grade > homework.max_points) {
            throw new AppError(`Grade must be between 0 and ${homework.max_points}`, 400);
        }

        // Apply late penalty if applicable
        let finalGrade = grade;
        if (submission.status === 'late' && homework.late_penalty_percent > 0) {
            const penalty = (homework.late_penalty_percent / 100) * grade;
            finalGrade = Math.max(0, grade - penalty);
        }
        submission.grade = finalGrade;
    }

    submission.feedback = feedback || submission.feedback;
    submission.status = 'graded';
    submission.graded_at = new Date();

    // Get teacher ID
    if (req.user.role === 'teacher') {
        const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        submission.graded_by = teacher._id;
    }

    await submission.save();

    const populated = await HomeworkSubmission.findOne({ _id: submission._id, org_id: req.org_id })
        .populate({
            path: 'student_id',
            populate: { path: 'user_id', select: 'personal_info email' }
        });

    // TRIGGER WHATSAPP ALERT
    if (populated.student_id?.whatsapp_notification_phone) {
        const studentName = `${populated.student_id.user_id.personal_info.first_name} ${populated.student_id.user_id.personal_info.last_name}`;
        sendHomeworkGradedAlert(
            populated.student_id.whatsapp_notification_phone,
            studentName,
            homework.subject_id?.subject_name || 'General',
            homework.title,
            submission.grade,
            homework.max_points
        ).catch(err => logger.error('[WHATSAPP-ERROR] Failed to send homework graded alert:', err));
    }

    res.status(200).json({
        success: true,
        data: populated
    });
});

// @desc    Archive old homework and clean up files
// @route   POST /api/homework/archive (internal/cron)
// @access  Admin only
const archiveOldHomework = asyncHandler(async (req, res) => {
    const archivedCount = await Homework.archiveOld();
    const cleanedFiles = await HomeworkSubmission.cleanOldFiles();

    res.status(200).json({
        success: true,
        message: `Archived ${archivedCount.modifiedCount} homework assignments, cleaned files from ${cleanedFiles} old submissions`
    });
});

module.exports = {
    createHomework,
    getHomework,
    getHomeworkById,
    updateHomework,
    deleteHomework,
    submitHomework,
    gradeSubmission,
    archiveOldHomework
};
