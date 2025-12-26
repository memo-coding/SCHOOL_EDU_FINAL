const { Subject, ClassSubject, Teacher, Student } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');
const { PAGINATION } = require('../config/constants');

const getSubjects = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = {};

  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const [subjects, total] = await Promise.all([
    Subject.find(filter)
      .skip(skip)
      .limit(limit)
      .sort({ subject_name: 1 }),
    Subject.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    message: 'Subjects retrieved successfully',
    data: {
      subjects,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(total / limit),
        total_records: total,
        per_page: limit
      }
    }
  });
});

const getSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);

  if (!subject) {
    return res.status(404).json({
      success: false,
      message: 'Subject not found',
      errors: ['No subject found with this ID']
    });
  }

  const classSubjects = await ClassSubject.find({
    subject_id: subject._id,
    status: 'active'
  })
    .populate('class_id', 'class_name grade section academic_year')
    .populate({
      path: 'teachers.teacher_id',
      populate: {
        path: 'user_id',
        select: 'personal_info'
      }
    });

  res.status(200).json({
    success: true,
    message: 'Subject retrieved successfully',
    data: {
      subject,
      classes: classSubjects
    }
  });
});

const createSubject = asyncHandler(async (req, res) => {
  const { subject_name, subject_code, description, credits, category } = req.body;

  const generatedCode = subject_code || await Subject.generateSubjectCode(subject_name);

  const existingSubject = await Subject.findOne({ subject_code: generatedCode.toUpperCase() });
  if (existingSubject) {
    return res.status(400).json({
      success: false,
      message: 'Subject code already exists',
      errors: ['A subject with this code already exists']
    });
  }

  const subject = await Subject.create({
    subject_name,
    subject_code: generatedCode,
    description,
    credits: credits || 1,
    category: category || 'core'
  });

  res.status(201).json({
    success: true,
    message: 'Subject created successfully',
    data: { subject }
  });
});

const updateSubject = asyncHandler(async (req, res) => {
  const { subject_name, description, credits, category, status } = req.body;

  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    return res.status(404).json({
      success: false,
      message: 'Subject not found',
      errors: ['No subject found with this ID']
    });
  }

  if (subject_name) subject.subject_name = subject_name;
  if (description !== undefined) subject.description = description;
  if (credits !== undefined) subject.credits = credits;
  if (category) subject.category = category;
  if (status) subject.status = status;

  await subject.save();

  res.status(200).json({
    success: true,
    message: 'Subject updated successfully',
    data: { subject }
  });
});

const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);

  if (!subject) {
    return res.status(404).json({
      success: false,
      message: 'Subject not found',
      errors: ['No subject found with this ID']
    });
  }

  const activeClassSubjects = await ClassSubject.countDocuments({
    subject_id: subject._id,
    status: 'active'
  });

  if (activeClassSubjects > 0) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete subject',
      errors: ['Subject is assigned to active classes. Remove assignments first.']
    });
  }

  await Teacher.updateMany(
    { subjects: subject._id },
    { $pull: { subjects: subject._id } }
  );

  await Subject.findByIdAndDelete(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Subject deleted successfully',
    data: null
  });
});

const getSubjectsWithStudents = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = {};

  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const [subjects, total] = await Promise.all([
    Subject.find(filter)
      .skip(skip)
      .limit(limit)
      .sort({ subject_name: 1 }),
    Subject.countDocuments(filter)
  ]);

  // For each subject, get all students enrolled through ClassSubject
  const subjectsWithStudents = await Promise.all(
    subjects.map(async (subject) => {
      // Find all class-subject relationships for this subject
      const classSubjects = await ClassSubject.find({
        subject_id: subject._id,
        status: 'active'
      })
        .populate('class_id', 'class_name grade section academic_year')
        .populate({
          path: 'teachers.teacher_id',
          select: 'teacher_code',
          populate: {
            path: 'user_id',
            select: 'personal_info'
          }
        });

      // Get all class IDs for this subject
      const classIds = classSubjects.map(cs => cs.class_id._id);

      // Find all students in these classes
      const students = await Student.find({
        class_id: { $in: classIds },
        academic_status: 'active'
      })
        .populate('user_id', 'username email personal_info')
        .populate('class_id', 'class_name grade section');

      // Format student data
      const formattedStudents = students.map(student => ({
        student_id: student._id,
        student_code: student.student_code,
        name: student.user_id?.personal_info
          ? `${student.user_id.personal_info.first_name || ''} ${student.user_id.personal_info.last_name || ''}`.trim()
          : 'N/A',
        email: student.user_id?.email || 'N/A',
        class: student.class_id?.class_name || 'N/A',
        grade: student.class_id?.grade || 'N/A',
        section: student.class_id?.section || 'N/A',
        academic_status: student.academic_status,
        fee_status: student.fee_status
      }));

      return {
        _id: subject._id,
        subject_name: subject.subject_name,
        subject_code: subject.subject_code,
        description: subject.description,
        credits: subject.credits,
        category: subject.category,
        status: subject.status,
        students: formattedStudents,
        total_students: formattedStudents.length,
        classes: classSubjects.map(cs => ({
          class_id: cs.class_id._id,
          class_name: cs.class_id.class_name,
          grade: cs.class_id.grade,
          section: cs.class_id.section
        }))
      };
    })
  );

  res.status(200).json({
    success: true,
    message: 'Subjects with students retrieved successfully',
    data: {
      subjects: subjectsWithStudents,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(total / limit),
        total_records: total,
        per_page: limit
      }
    }
  });
});

module.exports = {
  getSubjects,
  getSubject,
  createSubject,
  updateSubject,
  deleteSubject,
  getSubjectsWithStudents
};
