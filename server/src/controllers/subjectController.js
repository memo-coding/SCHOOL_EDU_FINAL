const { Subject, ClassSubject, Teacher, Student } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');
const { PAGINATION, ROLES } = require('../config/constants');
const mongoose = require('mongoose');
const cache = require('../utils/cache');
const logger = require('../utils/logger');

const getSubjects = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = { org_id: req.org_id };

  if (req.user.role === ROLES.TEACHER) {
    const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (teacher && teacher.subjects) {
      filter._id = { $in: teacher.subjects };
    } else {
      filter._id = { $in: [] };
    }
  }

  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.search) {
    filter.subject_name = new RegExp(req.query.search, 'i');
  }

  /* 
  // Cache key based on query params
  const cacheKey = `subjects_${JSON.stringify(req.query)}`;
  const cachedData = cache.getCache(cacheKey);
  if (cachedData) {
    logger.info(`[Cache] Cache hit for ${cacheKey}`);
    return res.status(200).json(cachedData);
  }
  */
  const cacheKey = `subjects_${JSON.stringify(req.query)}`;

  const [subjects, total] = await Promise.all([
    Subject.find(filter)
      .skip(skip)
      .limit(limit)
      .sort({ subject_name: 1 })
      .lean(),
    Subject.countDocuments(filter)
  ]);

  const responseData = {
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
  };

  // Cache the response
  cache.setCache(cacheKey, responseData, 600); // 10 minutes cache

  res.status(200).json(responseData);
});

const getSubject = asyncHandler(async (req, res) => {
  if (req.user.role === ROLES.TEACHER) {
    const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
    const isAssigned = teacher?.subjects?.some(s => s.toString() === req.params.id);
    if (!isAssigned) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found',
        errors: ['No subject found within your authorized scope']
      });
    }
  }

  const subject = await Subject.findOne({ _id: req.params.id, org_id: req.org_id });

  if (!subject) {
    return res.status(404).json({
      success: false,
      message: 'Subject not found',
      errors: ['No subject found with this ID']
    });
  }

  const classSubjects = await ClassSubject.find({
    subject_id: subject._id,
    org_id: req.org_id,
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

  const existingSubject = await Subject.findOne({ subject_code: generatedCode.toUpperCase(), org_id: req.org_id });
  if (existingSubject) {
    return res.status(400).json({
      success: false,
      message: 'Subject code already exists',
      errors: ['A subject with this code already exists']
    });
  }

  const subject = await Subject.create({
    subject_name,
    org_id: req.org_id,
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

  // Invalidate subjects cache
  cache.cache.keys().forEach(key => {
    if (key.startsWith('subjects_')) cache.deleteCache(key);
  });
});

const updateSubject = asyncHandler(async (req, res) => {
  const { subject_code, subject_name, description, credits, category, status } = req.body;

  const subject = await Subject.findOne({ _id: req.params.id, org_id: req.org_id });
  if (!subject) {
    return res.status(404).json({
      success: false,
      message: 'Subject not found',
      errors: ['No subject found with this ID']
    });
  }

  if (subject_name) subject.subject_name = subject_name;
  if (subject_code) subject.subject_code = subject_code;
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

  // Invalidate subjects cache
  cache.cache.keys().forEach(key => {
    if (key.startsWith('subjects_')) cache.deleteCache(key);
  });
});

const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, org_id: req.org_id });

  if (!subject) {
    return res.status(404).json({
      success: false,
      message: 'Subject not found',
      errors: ['No subject found with this ID']
    });
  }

  // Find ALL class-subject links for this subject (active and inactive)
  const allClassSubjects = await ClassSubject.find({
    subject_id: subject._id,
    org_id: req.org_id
  });

  const classSubjectIds = allClassSubjects.map(cs => cs._id);

  // Clean up all student enrollments for this subject
  if (classSubjectIds.length > 0) {
    await mongoose.model('StudentSubject').deleteMany({
      class_subject_id: { $in: classSubjectIds }
    });
  }

  // Clean up all class-subject assignments
  await ClassSubject.deleteMany({ subject_id: subject._id, org_id: req.org_id });

  // Remove from teachers
  await Teacher.updateMany(
    { subjects: subject._id, org_id: req.org_id },
    { $pull: { subjects: subject._id } }
  );

  // Delete the subject itself
  await Subject.findOneAndDelete({ _id: req.params.id, org_id: req.org_id });

  res.status(200).json({
    success: true,
    message: 'Subject deleted successfully',
    data: null
  });

  // Invalidate subjects cache
  cache.cache.keys().forEach(key => {
    if (key.startsWith('subjects_')) cache.deleteCache(key);
  });
});

const getSubjectsWithStudents = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = { org_id: req.org_id };

  if (req.user.role === ROLES.TEACHER) {
    const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (teacher && teacher.subjects) {
      filter._id = { $in: teacher.subjects.map(id => new mongoose.Types.ObjectId(id)) };
    } else {
      filter._id = { $in: [] };
    }
  }

  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.search) {
    const searchRegex = new RegExp(req.query.search, 'i');
    filter.$or = [
      { subject_name: searchRegex },
      { subject_code: searchRegex }
    ];
  }

  // OPTIMIZED: Using aggregation to avoid N+1 query problem
  const pipeline = [
    { $match: filter },
    { $sort: { subject_name: 1 } },
    { $skip: skip },
    { $limit: limit },
    // Join with ClassSubject
    {
      $lookup: {
        from: 'classsubjects',
        localField: '_id',
        foreignField: 'subject_id',
        pipeline: [
          { $match: { status: 'active', org_id: req.org_id } },
          {
            $lookup: {
              from: 'classes',
              localField: 'class_id',
              foreignField: '_id',
              as: 'class_info'
            }
          },
          { $unwind: '$class_info' },
          {
            $project: {
              class_id: 1,
              'class_info.class_name': 1,
              'class_info.grade': 1,
              'class_info.section': 1
            }
          }
        ],
        as: 'classSubjects'
      }
    },
    // Join with StudentSubject to get enrolled students
    {
      $lookup: {
        from: 'studentsubjects',
        let: { classSubjectIds: '$classSubjects._id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $in: ['$class_subject_id', '$$classSubjectIds'] },
                  { $eq: ['$status', 'enrolled'] }
                ]
              },
              org_id: req.org_id
            }
          },
          {
            $lookup: {
              from: 'students',
              localField: 'student_id',
              foreignField: '_id',
              as: 'student_doc'
            }
          },
          { $unwind: '$student_doc' },
          { $match: { 'student_doc.academic_status': 'active' } },
          {
            $lookup: {
              from: 'users',
              localField: 'student_doc.user_id',
              foreignField: '_id',
              as: 'user_info'
            }
          },
          { $unwind: '$user_info' },
          {
            $lookup: {
              from: 'classes',
              localField: 'student_doc.class_id',
              foreignField: '_id',
              as: 'class_info'
            }
          },
          { $unwind: '$class_info' },
          {
            $project: {
              _id: '$student_doc._id',
              student_code: '$student_doc.student_code',
              academic_status: '$student_doc.academic_status',
              fee_status: '$student_doc.fee_status',
              'user_info.personal_info.first_name': 1,
              'user_info.personal_info.last_name': 1,
              'user_info.email': 1,
              'class_info.class_name': 1,
              'class_info.grade': 1,
              'class_info.section': 1
            }
          }
        ],
        as: 'students'
      }
    },
    {
      $addFields: {
        total_students: { $size: '$students' }
      }
    },
    {
      $project: {
        _id: 1,
        subject_name: 1,
        subject_code: 1,
        description: 1,
        credits: 1,
        category: 1,
        status: 1,
        total_students: 1,
        classes: {
          $map: {
            input: '$classSubjects',
            as: 'cs',
            in: {
              class_id: '$$cs.class_id',
              class_name: '$$cs.class_info.class_name',
              grade: '$$cs.class_info.grade',
              section: '$$cs.class_info.section'
            }
          }
        },
        students: {
          $map: {
            input: '$students',
            as: 's',
            in: {
              student_id: '$$s._id',
              student_code: '$$s.student_code',
              name: {
                $trim: {
                  input: {
                    $concat: [
                      { $ifNull: ['$$s.user_info.personal_info.first_name', ''] },
                      ' ',
                      { $ifNull: ['$$s.user_info.personal_info.last_name', ''] }
                    ]
                  }
                }
              },
              email: '$$s.user_info.email',
              class: '$$s.class_info.class_name',
              grade: '$$s.class_info.grade',
              section: '$$s.class_info.section',
              academic_status: '$$s.academic_status',
              fee_status: '$$s.fee_status'
            }
          }
        }
      }
    }
  ];

  const [subjectsWithStudents, total] = await Promise.all([
    Subject.aggregate(pipeline),
    Subject.countDocuments(filter)
  ]);

  if (subjectsWithStudents.length > 0) {
    logger.debug('[DEBUG-SUBJECTS] First subject:', JSON.stringify(subjectsWithStudents[0], null, 2));
  }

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
