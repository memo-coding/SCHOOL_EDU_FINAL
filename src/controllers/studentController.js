const mongoose = require('mongoose');
const { User, Student, Class, Absence, Fee, ClassSubject, StudentSubject } = require('../models');
const { asyncHandler } = require('../middleware/errorHandler');
const { PAGINATION, ROLES } = require('../config/constants');

const getStudents = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const mongoFilter = {};

  if (req.query.class_id) {
    mongoFilter.class_id = new mongoose.Types.ObjectId(req.query.class_id);
  }
  if (req.query.academic_status) {
    mongoFilter.academic_status = req.query.academic_status;
  }
  if (req.query.fee_status) {
    mongoFilter.fee_status = req.query.fee_status;
  }

  if (req.user.role === ROLES.STUDENT) {
    mongoFilter.user_id = new mongoose.Types.ObjectId(req.user._id);
  }

  const pipeline = [
    { $match: mongoFilter },
    { $sort: { createdAt: -1 } },
    { $skip: skip },
    { $limit: limit },
    // Join with users
    {
      $lookup: {
        from: 'users',
        localField: 'user_id',
        foreignField: '_id',
        as: 'user_id'
      }
    },
    { $unwind: '$user_id' },
    // Join with classes
    {
      $lookup: {
        from: 'classes',
        localField: 'class_id',
        foreignField: '_id',
        as: 'class_id'
      }
    },
    { $unwind: '$class_id' },
    // Join with absences to count approved ones
    {
      $lookup: {
        from: 'absences',
        let: { studentId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$student_id', '$$studentId'] },
                  { $eq: ['$status', 'approved'] }
                ]
              }
            }
          },
          { $count: 'count' }
        ],
        as: 'absence_count'
      }
    },
    {
      $addFields: {
        total_absences: {
          $ifNull: [{ $arrayElemAt: ['$absence_count.count', 0] }, 0]
        }
      }
    },
    // Clean up temporary fields
    { $project: { absence_count: 0 } },
    // Project user_id fields to match populate behavior
    {
      $project: {
        'user_id.password': 0,
        'user_id.otp': 0,
        'user_id.otp_expires': 0,
        'user_id.refresh_token': 0
      }
    }
  ];

  const [students, total] = await Promise.all([
    Student.aggregate(pipeline),
    Student.countDocuments(mongoFilter)
  ]);

  console.log(`[DEBUG] getStudents (Aggregation): Found ${students.length} students out of ${total} total`);

  res.status(200).json({
    success: true,
    message: 'Students retrieved successfully',
    data: {
      students,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(total / limit),
        total_records: total,
        per_page: limit
      }
    }
  });
});

const getStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id)
    .populate('user_id', 'username email personal_info is_active')
    .populate('class_id', 'class_name grade section academic_year');

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student not found',
      errors: ['No student found with this ID']
    });
  }

  res.status(200).json({
    success: true,
    message: 'Student retrieved successfully',
    data: { student }
  });
});

const getStudentDetails = asyncHandler(async (req, res) => {
  const studentId = new mongoose.Types.ObjectId(req.params.id);

  const student = await Student.findById(studentId)
    .populate('user_id', 'username email personal_info is_active')
    .populate('class_id', 'class_name grade section academic_year');

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student not found',
      errors: ['No student found with this ID']
    });
  }

  const studentSubjects = await StudentSubject.find({
    student_id: studentId,
    status: 'enrolled'
  })
    .populate({
      path: 'class_subject_id',
      populate: {
        path: 'subject_id',
        select: 'subject_name subject_code credits'
      }
    })
    .populate({
      path: 'class_subject_id',
      populate: {
        path: 'teachers.teacher_id',
        select: 'teacher_code'
      }
    });

  const subjects = studentSubjects
    .filter(ss => ss.class_subject_id && ss.class_subject_id.subject_id)
    .map(ss => ({
      _id: ss.class_subject_id._id,
      subject_id: ss.class_subject_id.subject_id,
      teachers: ss.class_subject_id.teachers,
      status: ss.status
    }));

  const absenceCount = await Absence.countDocuments({
    student_id: studentId,
    status: 'approved'
  });

  const absenceBySubject = await Absence.getAbsenceBySubject(studentId);

  const feeSummary = await Fee.getStudentFeesSummary(studentId);

  const recentFees = await Fee.find({ student_id: studentId })
    .sort({ due_date: -1 })
    .limit(5);

  res.status(200).json({
    success: true,
    message: 'Student details retrieved successfully',
    data: {
      student,
      subjects: subjects,
      attendance: {
        total_absences: absenceCount,
        by_subject: absenceBySubject
      },
      fees: {
        summary: feeSummary,
        recent: recentFees
      }
    }
  });
});

const createStudent = asyncHandler(async (req, res) => {
  const { user_id, class_id, student_code, parent_info, enrollment_date } = req.body;

  const user = await User.findById(user_id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
      errors: ['User does not exist']
    });
  }

  if (user.role !== ROLES.STUDENT) {
    user.role = ROLES.STUDENT;
    await user.save({ validateBeforeSave: false });
  }

  const classExists = await Class.findById(class_id);
  if (!classExists) {
    return res.status(404).json({
      success: false,
      message: 'Class not found',
      errors: ['Class does not exist']
    });
  }

  const existingStudent = await Student.findOne({ user_id });
  if (existingStudent) {
    return res.status(400).json({
      success: false,
      message: 'Student already exists',
      errors: ['This user is already registered as a student']
    });
  }

  const generatedCode = student_code || await Student.generateStudentCode();

  const student = await Student.create({
    user_id,
    class_id,
    student_code: generatedCode,
    parent_info,
    enrollment_date
  });

  await classExists.updateStudentCount();

  const populatedStudent = await Student.findById(student._id)
    .populate('user_id', 'username email personal_info')
    .populate('class_id', 'class_name grade section');

  res.status(201).json({
    success: true,
    message: 'Student created successfully',
    data: { student: populatedStudent }
  });
});

const updateStudent = asyncHandler(async (req, res) => {
  const { class_id, parent_info, academic_status, fee_status } = req.body;

  const student = await Student.findById(req.params.id);
  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student not found',
      errors: ['No student found with this ID']
    });
  }

  const oldClassId = student.class_id;

  if (class_id) {
    const classExists = await Class.findById(class_id);
    if (!classExists) {
      return res.status(404).json({
        success: false,
        message: 'Class not found',
        errors: ['Class does not exist']
      });
    }
    student.class_id = class_id;
  }

  if (parent_info) {
    student.parent_info = { ...student.parent_info, ...parent_info };
  }
  if (academic_status) {
    student.academic_status = academic_status;
  }
  if (fee_status) {
    student.fee_status = fee_status;
  }

  await student.save();

  if (class_id && class_id.toString() !== oldClassId.toString()) {
    const [oldClass, newClass] = await Promise.all([
      Class.findById(oldClassId),
      Class.findById(class_id)
    ]);
    if (oldClass) await oldClass.updateStudentCount();
    if (newClass) await newClass.updateStudentCount();
  }

  const updatedStudent = await Student.findById(student._id)
    .populate('user_id', 'username email personal_info')
    .populate('class_id', 'class_name grade section');

  res.status(200).json({
    success: true,
    message: 'Student updated successfully',
    data: { student: updatedStudent }
  });
});

const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student not found',
      errors: ['No student found with this ID']
    });
  }

  const classId = student.class_id;

  await Student.findByIdAndDelete(req.params.id);

  const classDoc = await Class.findById(classId);
  if (classDoc) {
    await classDoc.updateStudentCount();
  }

  res.status(200).json({
    success: true,
    message: 'Student deleted successfully',
    data: null
  });
});

module.exports = {
  getStudents,
  getStudent,
  getStudentDetails,
  createStudent,
  updateStudent,
  deleteStudent
};
