const { asyncHandler, AppError } = require('../middleware/errorHandler');
const Course = require('../models/Course');
const ClassSubject = require('../models/ClassSubject');
const Class = require('../models/Class');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const Fee = require('../models/Fee');
const { ROLES } = require('../config/constants');
const { getIO } = require('../socket');
const logger = require('../utils/logger');

// @desc    Create a new course
// @route   POST /api/courses
// @access  Teacher
const createCourse = asyncHandler(async (req, res) => {
    const { class_subject_id, title, description, is_free, price } = req.body;
    const thumbnail = req.file ? `/uploads/materials/${req.file.filename}` : null;
    logger.info(`[DEBUG-COURSE] Creating Course. User: ${req.user?._id} Role: ${req.user?.role}`);
    logger.info(`[DEBUG-COURSE] Class Subject ID: ${class_subject_id}`);
    let teacherIdToAssign;

    if (req.user.role === ROLES.TEACHER) {
        // Verify ownership
        const teacherRecord = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacherRecord) {
            throw new AppError('Teacher profile not found', 404);
        }

        // Check if teacher is assigned to this ClassSubject OR teaches the subject
        const classSubject = await ClassSubject.findOne({
            _id: class_subject_id,
            org_id: req.org_id,
            $or: [
                { 'teachers.teacher_id': teacherRecord._id },
                { subject_id: { $in: teacherRecord.subjects || [] } }
            ]
        });

        if (!classSubject) {
            throw new AppError('You are not authorized to create courses for this subject', 403);
        }
        teacherIdToAssign = teacherRecord._id;
    } else if (req.user.role === ROLES.ADMIN || req.user.role === ROLES.SUPER_ADMIN) {
        // Admin Logic: Assign to the primary teacher of the subject
        const classSubject = await ClassSubject.findOne({ _id: class_subject_id, org_id: req.org_id });
        if (!classSubject) throw new AppError('Class Subject not found', 404);

        if (classSubject.teachers && classSubject.teachers.length > 0) {
            // Try to find is_primary, else first
            const primaryTeacher = classSubject.teachers.find(t => t.is_primary);
            teacherIdToAssign = primaryTeacher ? primaryTeacher.teacher_id : classSubject.teachers[0].teacher_id;
        } else {
            // No teacher assigned, allowed since teacher_id is now optional for Courses created by Admin
            teacherIdToAssign = null;
        }
    } else {
        throw new AppError('Unauthorized', 403);
    }

    const isFreeValue = is_free === 'true' || is_free === true;

    const course = await Course.create({
        org_id: req.org_id,
        class_subject_id,
        title,
        description,
        teacher_id: teacherIdToAssign,
        is_free: isFreeValue,
        price: (!isFreeValue && price) ? Number(price) : 0,
        thumbnail
    });

    // Notify class room
    const io = getIO();
    if (io) {
        const classSubject = await ClassSubject.findOne({ _id: class_subject_id, org_id: req.org_id });
        if (classSubject && classSubject.class_id) {
            io.to(`class_${classSubject.class_id.toString()}`).emit('new_course', {
                title: course.title,
                courseId: course._id
            });
        }
    }

    res.status(201).json({
        success: true,
        data: course
    });
});

// @desc    Get courses (Teacher: their created courses, Student: their class courses)
// @route   GET /api/courses
// @access  Private
const getCourses = asyncHandler(async (req, res) => {
    const { role, _id } = req.user;
    let query = {};

    if (role === ROLES.TEACHER) {
        const teacherRecord = await Teacher.findOne({ user_id: _id, org_id: req.org_id });
        if (!teacherRecord) throw new AppError('Teacher not found', 404);
        query = { teacher_id: teacherRecord._id, org_id: req.org_id };
    } else if (role === ROLES.STUDENT) {
        const studentRecord = await Student.findOne({ user_id: _id, org_id: req.org_id });
        if (!studentRecord) {
            // Return empty array if student profile not found
            logger.debug('Student profile not found for user:', _id);
            return res.status(200).json({ success: true, data: [] });
        }

        // Find ClassSubjects for student's class
        const classSubjects = await ClassSubject.find({ class_id: studentRecord.class_id, org_id: req.org_id });
        const classSubjectIds = classSubjects.map(cs => cs._id);

        query = { class_subject_id: { $in: classSubjectIds }, is_active: true, org_id: req.org_id };
    } else if (role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN) {
        // Admin sees all
        query = { org_id: req.org_id };
    } else {
        throw new AppError('Unauthorized', 403);
    }

    const courses = await Course.find(query)
        .populate({
            path: 'class_subject_id',
            populate: [
                { path: 'subject_id', select: 'subject_name' },
                { path: 'class_id', select: 'class_name grade section' }
            ]
        })
        .populate({
            path: 'teacher_id',
            populate: {
                path: 'user_id',
                select: 'personal_info.first_name personal_info.last_name'
            }
        })
        .sort('-createdAt');

    // For students: flag whether they have access to paid courses
    let coursesData = courses.map(c => c.toObject());
    if (role === ROLES.STUDENT) {
        const studentRecord = await Student.findOne({ user_id: _id, org_id: req.org_id });

        // Fetch all fees for this student related to courses in the list
        const courseIds = courses.map(c => c._id);
        const fees = await Fee.find({
            student_id: studentRecord?._id,
            related_course_id: { $in: courseIds },
            org_id: req.org_id
        }).lean();

        coursesData = coursesData.map(course => {
            if (course.is_free) {
                course.has_access = true;
            } else {
                course.has_access = course.paid_students?.some(
                    ps => ps.student_id?.toString() === studentRecord?._id?.toString()
                ) || false;

                // If no access, check for a pending fee
                if (!course.has_access) {
                    const courseFee = fees.find(f => f.related_course_id.toString() === course._id.toString());
                    if (courseFee) {
                        course.pending_fee_status = courseFee.status;
                        course.pending_fee_id = courseFee._id;
                    }
                }

                if (!course.has_access) {
                    course.materials = [];
                }
            }
            // Remove paid_students list from student view
            delete course.paid_students;
            return course;
        });
    } else {
        // Admin/teacher can see everything
        coursesData = coursesData.map(course => {
            course.has_access = true;
            return course;
        });
    }

    res.status(200).json({
        success: true,
        data: coursesData
    });
});

// @desc    Add material to course
// @route   POST /api/courses/:id/materials
// @access  Teacher
const addMaterial = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { title, type, url, description } = req.body;

    // Files handled by fields middleware, paths in req.files
    const files = req.files || {};
    let filePath = files.file ? `/uploads/materials/${files.file[0].filename}` : null;
    let thumbnailPath = files.thumbnail ? `/uploads/materials/${files.thumbnail[0].filename}` : null;
    let finalUrl = url;

    // Use file path as URL if uploaded
    if (type !== 'link' && filePath) {
        finalUrl = filePath;
    }

    const course = await Course.findOne({ _id: id, org_id: req.org_id });
    if (!course) throw new AppError('Course not found', 404);

    // Verify ownership
    if (req.user.role === ROLES.TEACHER) {
        const teacherRecord = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacherRecord || course.teacher_id.toString() !== teacherRecord._id.toString()) {
            throw new AppError('Unauthorized', 403);
        }
    } else if (req.user.role === ROLES.ADMIN || req.user.role === ROLES.SUPER_ADMIN) {
        // Admin allowed to add material to any course
    } else {
        throw new AppError('Unauthorized', 403);
    }

    course.materials.push({
        title,
        type,
        url: finalUrl,
        file_path: filePath,
        description,
        thumbnail: thumbnailPath
    });

    await course.save();

    // Notify class room
    const io = getIO();
    if (io) {
        const classSubject = await ClassSubject.findOne({ _id: course.class_subject_id, org_id: req.org_id });
        if (classSubject && classSubject.class_id) {
            io.to(`class_${classSubject.class_id.toString()}`).emit('new_material', {
                title: title,
                courseId: course._id
            });
        }
    }

    res.status(200).json({
        success: true,
        data: course
    });
});

// @desc    Update material in a course
// @route   PUT /api/courses/:courseId/materials/:materialId
// @access  Teacher/Admin
const updateMaterial = asyncHandler(async (req, res) => {
    const { courseId, materialId } = req.params;
    const { title, type, url, description } = req.body;

    const course = await Course.findOne({ _id: courseId, org_id: req.org_id });
    if (!course) throw new AppError('Course not found', 404);

    // Verify ownership
    if (req.user.role === ROLES.TEACHER) {
        const teacherRecord = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacherRecord || course.teacher_id.toString() !== teacherRecord._id.toString()) {
            throw new AppError('Unauthorized', 403);
        }
    } else if (req.user.role !== ROLES.ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
        throw new AppError('Unauthorized', 403);
    }

    const material = course.materials.id(materialId);
    if (!material) {
        throw new AppError('Material not found', 404);
    }

    // Files handled by fields middleware, paths in req.files
    const files = req.files || {};
    let filePath = files.file ? `/uploads/materials/${files.file[0].filename}` : material.file_path;
    let thumbnailPath = files.thumbnail ? `/uploads/materials/${files.thumbnail[0].filename}` : material.thumbnail;
    let finalUrl = url || material.url;

    // Use file path as URL if a new file is uploaded
    if (type !== 'link' && files.file) {
        finalUrl = filePath;
    } else if (type === 'link') {
        filePath = null; // Clear file path if changing to link
    }

    if (title) material.title = title;
    if (type) material.type = type;
    if (finalUrl) material.url = finalUrl;
    if (filePath !== undefined) material.file_path = filePath;
    if (description !== undefined) material.description = description;
    if (thumbnailPath !== undefined) material.thumbnail = thumbnailPath;

    await course.save();

    res.status(200).json({
        success: true,
        data: course
    });
});

// @desc    Delete material from a course
// @route   DELETE /api/courses/:courseId/materials/:materialId
// @access  Teacher/Admin
const deleteMaterial = asyncHandler(async (req, res) => {
    const { courseId, materialId } = req.params;

    const course = await Course.findOne({ _id: courseId, org_id: req.org_id });
    if (!course) throw new AppError('Course not found', 404);

    // Verify ownership
    if (req.user.role === ROLES.TEACHER) {
        const teacherRecord = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacherRecord || course.teacher_id.toString() !== teacherRecord._id.toString()) {
            throw new AppError('Unauthorized', 403);
        }
    } else if (req.user.role !== ROLES.ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
        throw new AppError('Unauthorized', 403);
    }

    const material = course.materials.id(materialId);
    if (!material) {
        throw new AppError('Material not found', 404);
    }

    // Remove the material from the array
    course.materials.pull(materialId);

    // Also delete any associated video comments
    const VideoComment = require('../models/VideoComment');
    await VideoComment.deleteMany({ material_id: materialId });

    await course.save();

    res.status(200).json({
        success: true,
        data: course,
        message: 'Material deleted successfully'
    });
});


// @desc    Record payment for a paid course (unlock for student)
// @route   POST /api/courses/:id/pay
// @access  Admin/SuperAdmin
const recordCoursePayment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { student_id, payment_method } = req.body;

    const course = await Course.findOne({ _id: id, org_id: req.org_id });
    if (!course) throw new AppError('Course not found', 404);

    if (course.is_free) {
        throw new AppError('This course is free, no payment needed', 400);
    }

    // Check if student already paid
    const alreadyPaid = course.paid_students.some(
        ps => ps.student_id?.toString() === student_id
    );
    if (alreadyPaid) {
        throw new AppError('Student already has access to this course', 400);
    }

    course.paid_students.push({
        student_id,
        payment_method: payment_method || 'cash',
        paid_at: new Date()
    });

    await course.save();

    res.status(200).json({
        success: true,
        message: 'Payment recorded, student now has access',
        data: course
    });
});

// @desc    Update course
// @route   PUT /api/courses/:id
// @access  Teacher/Admin
const updateCourse = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { title, description, is_free, price, class_subject_id } = req.body;

    let course = await Course.findOne({ _id: id, org_id: req.org_id });
    if (!course) throw new AppError('Course not found', 404);

    const oldClassSubjectId = course.class_subject_id;

    // Verify ownership/authorization for the course
    if (req.user.role === ROLES.TEACHER) {
        const teacherRecord = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacherRecord || !course.teacher_id || course.teacher_id.toString() !== teacherRecord._id.toString()) {
            logger.warn(`[DEBUG-COURSE] Unauthorized course update attempt by teacher ${req.user._id}. Course teacher_id: ${course.teacher_id}`);
            throw new AppError('Unauthorized', 403);
        }
    } else if (req.user.role !== ROLES.ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
        throw new AppError('Unauthorized', 403);
    }

    // If class_subject_id is changing, verify authorization for the new one
    if (class_subject_id && class_subject_id.toString() !== (course.class_subject_id ? course.class_subject_id.toString() : '')) {
        logger.info(`[DEBUG-COURSE] ClassSubject changing from ${course.class_subject_id} to ${class_subject_id}`);
        if (req.user.role === ROLES.TEACHER) {
            const teacherRecord = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
            const classSubject = await ClassSubject.findOne({
                _id: class_subject_id,
                org_id: req.org_id,
                $or: [
                    { 'teachers.teacher_id': teacherRecord._id },
                    { subject_id: { $in: teacherRecord.subjects || [] } }
                ]
            });
            if (!classSubject) {
                logger.warn(`[DEBUG-COURSE] Teacher not authorized for target ClassSubject: ${class_subject_id}`);
                throw new AppError('You are not authorized to move this course to the target subject', 403);
            }
        } else {
            const classSubject = await ClassSubject.findOne({ _id: class_subject_id, org_id: req.org_id });
            if (!classSubject) throw new AppError('Target Class Subject not found', 404);
        }
        course.class_subject_id = class_subject_id;
    }

    // Update fields
    if (title) course.title = title;
    if (description !== undefined) course.description = description;

    // Explicitly log the updates
    logger.info(`[DEBUG-COURSE] Updating course ${id}. Title: ${title}, ClassSubject: ${class_subject_id}`);

    if (is_free !== undefined) {
        course.is_free = String(is_free) === 'true';
        course.price = course.is_free ? 0 : (price !== undefined ? Number(price) : course.price);
    } else if (price !== undefined) {
        course.price = course.is_free ? 0 : Number(price);
    }

    if (req.file) {
        course.thumbnail = `/uploads/materials/${req.file.filename}`;
    }

    await course.save();
    logger.info('[DEBUG-COURSE] Course saved successfully');

    // Notify new class room if class_subject_id changed
    if (class_subject_id && class_subject_id !== oldClassSubjectId.toString()) {
        const io = getIO();
        if (io) {
            const classSubject = await ClassSubject.findOne({ _id: class_subject_id, org_id: req.org_id });
            if (classSubject && classSubject.class_id) {
                io.to(`class_${classSubject.class_id.toString()}`).emit('new_course', {
                    title: course.title,
                    courseId: course._id,
                    moved: true
                });
            }
        }
    }

    // Refetch with population to ensure frontend gets updated nested data
    const updatedCourse = await Course.findById(id)
        .populate({
            path: 'class_subject_id',
            populate: [
                { path: 'subject_id', select: 'subject_name text' }, // Added text just in case it's used elsewhere
                { path: 'class_id', select: 'class_name grade section' }
            ]
        })
        .populate({
            path: 'teacher_id',
            populate: {
                path: 'user_id',
                select: 'personal_info.first_name personal_info.last_name'
            }
        });

    logger.debug('Returning updated populated course');

    res.status(200).json({
        success: true,
        data: updatedCourse
    });
});

// @desc    Delete course
// @route   DELETE /api/courses/:id
// @access  Teacher/Admin
const deleteCourse = asyncHandler(async (req, res) => {
    const { id } = req.params;

    let course = await Course.findOne({ _id: id, org_id: req.org_id });
    if (!course) throw new AppError('Course not found', 404);

    // Verify ownership
    if (req.user.role === ROLES.TEACHER) {
        const teacherRecord = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
        if (!teacherRecord || course.teacher_id.toString() !== teacherRecord._id.toString()) {
            throw new AppError('Unauthorized', 403);
        }
    } else if (req.user.role !== ROLES.ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
        throw new AppError('Unauthorized', 403);
    }

    await course.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Course deleted successfully'
    });
});

// @desc    Mark all courses as viewed for current user
// @route   POST /api/courses/mark-viewed
// @access  Private
const markCoursesViewed = asyncHandler(async (req, res) => {
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.user._id, {
        last_courses_viewed: Date.now()
    });

    res.status(200).json({
        success: true,
        message: 'Courses marked as viewed'
    });
});

const checkoutCourse = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const course = await Course.findOne({ _id: id, org_id: req.org_id });
    if (!course || !course.is_active) {
        throw new AppError('Course not found or inactive', 404);
    }

    if (course.is_free) {
        throw new AppError('This course is free, no payment needed', 400);
    }

    const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (!student) {
        throw new AppError('Student profile not found', 404);
    }

    // Check if student already owns it or is in paid_students
    const hasAccess = course.paid_students.some(
        ps => ps.student_id?.toString() === student._id.toString()
    );
    if (hasAccess) {
        throw new AppError('You already have access to this course', 400);
    }

    // Check for existing pending fee
    const existingFee = await Fee.findOne({
        student_id: student._id,
        related_course_id: course._id,
        status: { $in: ['pending', 'pending_approval', 'partial', 'overdue'] },
        org_id: req.org_id
    });

    if (existingFee) {
        return res.status(200).json({
            success: true,
            message: 'A payment is already pending for this course.',
            data: {
                feeId: existingFee._id,
                amount: existingFee.amount
            }
        });
    }

    // Create a Fee instance for this course
    const fee = await Fee.create({
        student_id: student._id,
        academic_year: course.class_subject_id ? (await ClassSubject.findById(course.class_subject_id)).academic_year : '2025/2026',
        term: 'first', // Default or derived
        fee_type: 'activities', // Or another appropriate type
        description: `Course Purchase: ${course.title}`,
        amount: course.price,
        due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Due in 7 days
        status: 'pending',
        related_course_id: course._id,
        created_by: req.user._id,
        org_id: req.org_id
    });

    res.status(201).json({
        success: true,
        message: 'Fee generated successfully. Please proceed to payment.',
        data: {
            feeId: fee._id,
            amount: fee.amount
        }
    });
});

module.exports = {
    createCourse,
    getCourses,
    addMaterial,
    updateMaterial,
    deleteMaterial,
    recordCoursePayment,
    updateCourse,
    deleteCourse,
    markCoursesViewed,
    checkoutCourse
};
