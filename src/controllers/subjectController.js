const { Subject, ClassSubject, Teacher } = require('../models');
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

module.exports = {
  getSubjects,
  getSubject,
  createSubject,
  updateSubject,
  deleteSubject
};
