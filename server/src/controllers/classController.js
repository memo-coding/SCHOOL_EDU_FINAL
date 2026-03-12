const { Class, Teacher, Student, ClassSubject } = require('../models');
const logActivity = require('../utils/activityLogger');
const { asyncHandler } = require('../middleware/errorHandler');
const { PAGINATION, ROLES } = require('../config/constants');
const cache = require('../utils/cache');
const logger = require('../utils/logger');

const getClasses = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = { org_id: req.org_id };

  if (req.user.role === ROLES.TEACHER) {
    const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (teacher) {
      const [classSubjects, ledClasses, subjectClasses] = await Promise.all([
        ClassSubject.find({ 'teachers.teacher_id': teacher._id, org_id: req.org_id }).select('class_id'),
        Class.find({ head_teacher: teacher._id, org_id: req.org_id }).select('_id'),
        ClassSubject.find({ subject_id: { $in: teacher.subjects || [] }, org_id: req.org_id }).select('class_id')
      ]);
      const teacherClassIds = [...new Set([
        ...classSubjects.map(cs => cs.class_id.toString()),
        ...ledClasses.map(c => c._id.toString()),
        ...subjectClasses.map(cs => cs.class_id.toString())
      ])];
      filter._id = { $in: teacherClassIds };
    } else {
      filter._id = { $in: [] };
    }
  }
  if (req.query.grade) filter.grade = req.query.grade;
  if (req.query.academic_year) filter.academic_year = req.query.academic_year;
  if (req.query.status) filter.status = req.query.status;

  /* 
  // Cache key based on query params
  const cacheKey = `classes_${JSON.stringify(req.query)}`;
  const cachedData = cache.getCache(cacheKey);
  if (cachedData) {
    logger.info(`[Cache] Cache hit for ${cacheKey}`);
    return res.status(200).json(cachedData);
  }
  */
  const cacheKey = `classes_${JSON.stringify(req.query)}`;

  const [classes, total] = await Promise.all([
    Class.find(filter)
      .populate('head_teacher', 'teacher_code')
      .skip(skip)
      .limit(limit)
      .sort({ grade: 1, section: 1 })
      .lean(),
    Class.countDocuments(filter)
  ]);

  const responseData = {
    success: true,
    message: 'Classes retrieved successfully',
    data: {
      classes,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(total / limit),
        total_records: total,
        per_page: limit
      }
    }
  };

  // Cache the response
  cache.setCache(cacheKey, responseData, 600); // 10 minutes cache

  res.status(200).json(responseData);
});

const getClass = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.TEACHER) {
    const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (teacher) {
      const [classSubjects, ledClasses, subjectClasses] = await Promise.all([
        ClassSubject.find({ 'teachers.teacher_id': teacher._id, org_id: req.org_id }).select('class_id'),
        Class.find({ head_teacher: teacher._id, org_id: req.org_id }).select('_id'),
        ClassSubject.find({ subject_id: { $in: teacher.subjects || [] }, org_id: req.org_id }).select('class_id')
      ]);
      const teacherClassIds = [...new Set([
        ...classSubjects.map(cs => cs.class_id.toString()),
        ...ledClasses.map(c => c._id.toString()),
        ...subjectClasses.map(cs => cs.class_id.toString())
      ])];

      if (!teacherClassIds.includes(req.params.id)) {
        return res.status(404).json({
          success: false,
          message: 'Class not found',
          errors: ['No class found within your authorized scope']
        });
      }
    } else {
      return res.status(404).json({
        success: false,
        message: 'Class not found',
        errors: ['No class found within your authorized scope']
      });
    }
  }

  const classDoc = await Class.findOne({ _id: req.params.id, org_id: req.org_id })
    .populate({
      path: 'head_teacher',
      populate: {
        path: 'user_id',
        select: 'personal_info email'
      }
    });

  if (!classDoc) {
    return res.status(404).json({
      success: false,
      message: 'Class not found',
      errors: ['No class found with this ID']
    });
  }

  const [students, classSubjects] = await Promise.all([
    Student.find({ class_id: classDoc._id, org_id: req.org_id, academic_status: 'active' })
      .populate('user_id', 'personal_info email')
      .select('student_code academic_status fee_status'),
    ClassSubject.find({ class_id: classDoc._id, org_id: req.org_id, status: 'active' })
      .populate('subject_id', 'subject_name subject_code credits')
      .populate({
        path: 'teachers.teacher_id',
        populate: {
          path: 'user_id',
          select: 'personal_info'
        }
      })
  ]);

  res.status(200).json({
    success: true,
    message: 'Class retrieved successfully',
    data: {
      class: classDoc,
      students,
      subjects: classSubjects
    }
  });
});

const createClass = asyncHandler(async (req, res) => {
  const { class_name, grade, section, academic_year, capacity, head_teacher, room_number, subject_ids } = req.body;

  const existingClass = await Class.findOne({ grade, section, academic_year, org_id: req.org_id });
  if (existingClass) {
    return res.status(400).json({
      success: false,
      message: 'Class already exists',
      errors: ['A class with this grade, section, and academic year already exists']
    });
  }

  if (head_teacher) {
    const teacher = await Teacher.findById(head_teacher);
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found',
        errors: ['Head teacher does not exist']
      });
    }
  }

  const newClass = await Class.create({
    class_name,
    org_id: req.org_id,
    grade,
    section,
    academic_year,
    capacity: capacity || 30,
    head_teacher,
    room_number,
    monthly_tuition_fee: req.body.monthly_tuition_fee || 0,
    session_fee: req.body.session_fee || 0
  });

  // Handle initial subject assignment
  if (Array.isArray(subject_ids) && subject_ids.length > 0) {
    const classSubjects = subject_ids.map(subjectId => ({
      class_id: newClass._id,
      org_id: req.org_id,
      subject_id: subjectId,
      academic_year: academic_year,
      status: 'active'
    }));
    await ClassSubject.insertMany(classSubjects);
  }

  const populatedClass = await Class.findOne({ _id: newClass._id, org_id: req.org_id })
    .populate('head_teacher', 'teacher_code');

  await logActivity(req, 'CREATE', 'Class', populatedClass);

  res.status(201).json({
    success: true,
    message: 'Class created successfully',
    data: { class: populatedClass }
  });

  // Invalidate classes cache
  cache.cache.keys().forEach(key => {
    if (key.startsWith('classes_')) cache.deleteCache(key);
  });
});

const updateClass = asyncHandler(async (req, res) => {
  const { class_name, grade, section, academic_year, capacity, head_teacher, room_number, status } = req.body;

  const classDoc = await Class.findOne({ _id: req.params.id, org_id: req.org_id });
  if (!classDoc) {
    return res.status(404).json({
      success: false,
      message: 'Class not found',
      errors: ['No class found with this ID']
    });
  }

  if (head_teacher) {
    const teacher = await Teacher.findById(head_teacher);
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found',
        errors: ['Head teacher does not exist']
      });
    }
    classDoc.head_teacher = head_teacher;
  }

  if (class_name) classDoc.class_name = class_name;
  if (grade) classDoc.grade = grade;
  if (section) classDoc.section = section;
  if (academic_year) classDoc.academic_year = academic_year;
  if (capacity) classDoc.capacity = capacity;
  if (room_number !== undefined) classDoc.room_number = room_number;
  if (req.body.monthly_tuition_fee !== undefined) classDoc.monthly_tuition_fee = req.body.monthly_tuition_fee;
  if (req.body.session_fee !== undefined) classDoc.session_fee = req.body.session_fee;
  if (status) classDoc.status = status;

  await classDoc.save();

  // Handle subject updates if provided
  if (req.body.subject_ids && Array.isArray(req.body.subject_ids)) {
    const incomingSubjectIds = req.body.subject_ids.map(id => id.toString());
    const existingClassSubjects = await ClassSubject.find({ class_id: classDoc._id, org_id: req.org_id });

    // Deactivate removed subjects
    const subjectsToRemove = existingClassSubjects.filter(cs => !incomingSubjectIds.includes(cs.subject_id.toString()) && cs.status === 'active');
    if (subjectsToRemove.length > 0) {
      await ClassSubject.updateMany(
        { _id: { $in: subjectsToRemove.map(cs => cs._id) } },
        { $set: { status: 'inactive' } }
      );
    }

    // Reactivate or insert incoming subjects
    const reactivations = [];
    const newInsertions = [];
    for (const subjectId of incomingSubjectIds) {
      const existingDoc = existingClassSubjects.find(cs => cs.subject_id.toString() === subjectId);
      if (existingDoc) {
        if (existingDoc.status !== 'active') {
          reactivations.push(existingDoc._id);
        }
      } else {
        newInsertions.push({
          class_id: classDoc._id,
          org_id: req.org_id,
          subject_id: subjectId,
          academic_year: classDoc.academic_year,
          status: 'active'
        });
      }
    }

    if (reactivations.length > 0) {
      await ClassSubject.updateMany(
        { _id: { $in: reactivations } },
        { $set: { status: 'active' } }
      );
    }
    if (newInsertions.length > 0) {
      await ClassSubject.insertMany(newInsertions);
    }
  }

  const updatedClass = await Class.findOne({ _id: classDoc._id, org_id: req.org_id })
    .populate('head_teacher', 'teacher_code');

  await logActivity(req, 'UPDATE', 'Class', updatedClass, {
    updatedFields: Object.keys(req.body)
  });

  res.status(200).json({
    success: true,
    message: 'Class updated successfully',
    data: { class: updatedClass }
  });

  // Invalidate classes cache
  cache.cache.keys().forEach(key => {
    if (key.startsWith('classes_')) cache.deleteCache(key);
  });
});

const deleteClass = asyncHandler(async (req, res) => {
  const classDoc = await Class.findOne({ _id: req.params.id, org_id: req.org_id });

  if (!classDoc) {
    return res.status(404).json({
      success: false,
      message: 'Class not found',
      errors: ['No class found with this ID']
    });
  }

  const activeStudents = await Student.countDocuments({
    class_id: classDoc._id,
    org_id: req.org_id,
    academic_status: 'active'
  });

  if (activeStudents > 0) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete class',
      errors: ['Class has active students. Transfer or remove students first.']
    });
  }

  await ClassSubject.deleteMany({ class_id: classDoc._id, org_id: req.org_id });

  await logActivity(req, 'DELETE', 'Class', classDoc);

  await Class.findOneAndDelete({ _id: req.params.id, org_id: req.org_id });

  res.status(200).json({
    success: true,
    message: 'Class deleted successfully',
    data: null
  });

  // Invalidate classes cache
  cache.cache.keys().forEach(key => {
    if (key.startsWith('classes_')) cache.deleteCache(key);
  });
});

module.exports = {
  getClasses,
  getClass,
  createClass,
  updateClass,
  deleteClass
};
