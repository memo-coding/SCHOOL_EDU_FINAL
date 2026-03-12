const { ClassSubject, Class, Subject, Teacher } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');
const { PAGINATION } = require('../config/constants');

const getClassSubjects = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = { org_id: req.org_id };

  if (req.query.teacher_id) {
    const teacher = await Teacher.findOne({
      $or: [
        { _id: req.query.teacher_id },
        { user_id: req.query.teacher_id }
      ],
      org_id: req.org_id
    });
    if (teacher) {
      filter.$or = [
        { 'teachers.teacher_id': teacher._id },
        { subject_id: { $in: teacher.subjects || [] } }
      ];
    } else {
      // If teacher not found, return empty results for this filter
      filter._id = { $in: [] };
    }
  }

  const [classSubjects, total] = await Promise.all([
    ClassSubject.find(filter)
      .populate('class_id', 'class_name grade section academic_year')
      .populate('subject_id', 'subject_name subject_code credits')
      .populate({
        path: 'teachers.teacher_id',
        populate: {
          path: 'user_id',
          select: 'personal_info'
        }
      })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    ClassSubject.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    message: 'Class subjects retrieved successfully',
    data: {
      class_subjects: classSubjects,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(total / limit),
        total_records: total,
        per_page: limit
      }
    }
  });
});

const getClassSubject = asyncHandler(async (req, res) => {
  const classSubject = await ClassSubject.findOne({ _id: req.params.id, org_id: req.org_id })
    .populate('class_id', 'class_name grade section academic_year')
    .populate('subject_id', 'subject_name subject_code credits')
    .populate({
      path: 'teachers.teacher_id',
      populate: {
        path: 'user_id',
        select: 'personal_info email'
      }
    });

  if (!classSubject) {
    return res.status(404).json({
      success: false,
      message: 'Class subject not found',
      errors: ['No class subject found with this ID']
    });
  }

  res.status(200).json({
    success: true,
    message: 'Class subject retrieved successfully',
    data: { class_subject: classSubject }
  });
});

const createClassSubject = asyncHandler(async (req, res) => {
  const { class_id, subject_id, teachers, academic_year, subject_fee } = req.body;

  const [classDoc, subject] = await Promise.all([
    Class.findOne({ _id: class_id, org_id: req.org_id }),
    Subject.findOne({ _id: subject_id, org_id: req.org_id })
  ]);

  if (!classDoc) {
    return res.status(404).json({
      success: false,
      message: 'Class not found',
      errors: ['Class does not exist']
    });
  }

  if (!subject) {
    return res.status(404).json({
      success: false,
      message: 'Subject not found',
      errors: ['Subject does not exist']
    });
  }

  const existingClassSubject = await ClassSubject.findOne({
    class_id,
    subject_id,
    academic_year: academic_year || classDoc.academic_year,
    org_id: req.org_id
  });

  if (existingClassSubject) {
    return res.status(400).json({
      success: false,
      message: 'Class subject already exists',
      errors: ['This subject is already assigned to this class for this academic year']
    });
  }

  if (teachers && teachers.length > 0) {
    const teacherIds = teachers.map(t => t.teacher_id);
    const validTeachers = await Teacher.find({ _id: { $in: teacherIds }, org_id: req.org_id });
    if (validTeachers.length !== teacherIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Invalid teachers',
        errors: ['One or more teachers do not exist']
      });
    }
  }

  const classSubject = await ClassSubject.create({
    class_id,
    org_id: req.org_id,
    subject_id,
    teachers: teachers || [],
    academic_year: academic_year || classDoc.academic_year,
    subject_fee: subject_fee || 0
  });

  const populatedClassSubject = await ClassSubject.findOne({ _id: classSubject._id, org_id: req.org_id })
    .populate('class_id', 'class_name grade section')
    .populate('subject_id', 'subject_name subject_code')
    .populate('teachers.teacher_id', 'teacher_code');

  res.status(201).json({
    success: true,
    message: 'Class subject created successfully',
    data: { class_subject: populatedClassSubject }
  });
});

const updateClassSubject = asyncHandler(async (req, res) => {
  const { teachers, status, subject_fee } = req.body;

  const classSubject = await ClassSubject.findOne({ _id: req.params.id, org_id: req.org_id });
  if (!classSubject) {
    return res.status(404).json({
      success: false,
      message: 'Class subject not found',
      errors: ['No class subject found with this ID']
    });
  }

  if (teachers) {
    const teacherIds = teachers.map(t => t.teacher_id);
    const validTeachers = await Teacher.find({ _id: { $in: teacherIds }, org_id: req.org_id });
    if (validTeachers.length !== teacherIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Invalid teachers',
        errors: ['One or more teachers do not exist']
      });
    }
    classSubject.teachers = teachers;
  }
  if (status) classSubject.status = status;
  if (subject_fee !== undefined) classSubject.subject_fee = subject_fee;

  await classSubject.save();

  const updatedClassSubject = await ClassSubject.findOne({ _id: classSubject._id, org_id: req.org_id })
    .populate('class_id', 'class_name grade section')
    .populate('subject_id', 'subject_name subject_code')
    .populate('teachers.teacher_id', 'teacher_code');

  res.status(200).json({
    success: true,
    message: 'Class subject updated successfully',
    data: { class_subject: updatedClassSubject }
  });
});

const deleteClassSubject = asyncHandler(async (req, res) => {
  const classSubject = await ClassSubject.findOne({ _id: req.params.id, org_id: req.org_id });

  if (!classSubject) {
    return res.status(404).json({
      success: false,
      message: 'Class subject not found',
      errors: ['No class subject found with this ID']
    });
  }

  await ClassSubject.findOneAndDelete({ _id: req.params.id, org_id: req.org_id });

  res.status(200).json({
    success: true,
    message: 'Class subject deleted successfully',
    data: null
  });
});

module.exports = {
  getClassSubjects,
  getClassSubject,
  createClassSubject,
  updateClassSubject,
  deleteClassSubject
};
