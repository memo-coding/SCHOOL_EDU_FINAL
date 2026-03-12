const mongoose = require('mongoose');
const { User, Student, Class, Absence, Fee, ClassSubject, StudentSubject, Setting, ExamResult, Notification, Teacher } = require('../models');
const { getIO } = require('../socket');
const logActivity = require('../utils/activityLogger');
const { asyncHandler } = require('../middleware/errorHandler');
const { PAGINATION, ROLES } = require('../config/constants');

const getStudents = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const mongoFilter = { org_id: req.org_id };

  // Teacher Restricted Access
  if (req.user.role === ROLES.TEACHER) {
    const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (!teacher) {
      return res.status(200).json({
        success: true,
        data: { students: [], stats: null, pagination: { current_page: page, total_pages: 0, total_records: 0, per_page: limit } }
      });
    }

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

    if (teacherClassIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: { students: [], stats: null, pagination: { current_page: page, total_pages: 0, total_records: 0, per_page: limit } }
      });
    }

    mongoFilter.class_id = { $in: teacherClassIds.map(id => new mongoose.Types.ObjectId(id)) };
  }

  try {
    const studentUsers = await User.find({ role: ROLES.STUDENT, org_id: req.org_id }).select('_id personal_info');
    const existingProfiles = await Student.find({ org_id: req.org_id }).select('user_id');
    const existingUserIds = new Set(existingProfiles.map(p => p.user_id.toString()));

    const missingProfiles = studentUsers.filter(u => !existingUserIds.has(u._id.toString()));

    if (missingProfiles.length > 0) {
      console.log(`[Sync] Found ${missingProfiles.length} student users without profiles. Creating...`);
      for (const user of missingProfiles) {
        try {
          const studentCode = await Student.generateStudentCode();
          await Student.create({
            user_id: user._id,
            org_id: req.org_id,
            student_code: studentCode,
            whatsapp_notification_phone: user.personal_info?.phones?.[0]?.number || '0000000000',
            class_id: null,
            academic_status: 'active',
            fee_status: 'pending'
          });
        } catch (e) { console.error('Error creating profile:', e); }
      }
    }
  } catch (err) {
    console.error('[Sync] Error checking profiles:', err);
  }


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

  if (req.query.deletion_status) {
    mongoFilter['deletion_request.status'] = req.query.deletion_status;
  }

  // Optimized Search Logic: Search User collection first for performance
  if (req.query.search) {
    const searchRegex = new RegExp(req.query.search, 'i');
    const matchingUsers = await User.find({
      org_id: req.org_id,
      $or: [
        { email: searchRegex },
        { 'personal_info.first_name': searchRegex },
        { 'personal_info.last_name': searchRegex },
        { 'personal_info.phones.number': searchRegex }
      ]
    }).select('_id').lean();

    const userIds = matchingUsers.map(u => u._id);

    mongoFilter.$or = [
      { student_code: searchRegex },
      { user_id: { $in: userIds } },
      { whatsapp_notification_phone: searchRegex }
    ];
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
    { $unwind: { path: '$class_id', preserveNullAndEmptyArrays: true } },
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
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } }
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
    // Project user_id fields
    {
      $project: {
        absence_count: 0,
        'user_id.password': 0,
        'user_id.otp': 0,
        'user_id.otp_expires': 0,
        'user_id.refresh_token': 0,
        'user_id.personal_info.address': 0
      }
    }
  ];

  // Optimization: Fetch total count parallel with aggregation
  const [students, total, globalStats] = await Promise.all([
    Student.aggregate(pipeline),
    Student.countDocuments(mongoFilter),
    req.query.include_stats === 'true' ?
      Student.aggregate([
        { $match: { org_id: req.org_id } },
        { $match: mongoFilter },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$academic_status', 'active'] }, 1, 0] } },
            graduated: { $sum: { $cond: [{ $eq: ['$academic_status', 'graduated'] }, 1, 0] } },
            suspended: { $sum: { $cond: [{ $eq: ['$academic_status', 'suspended'] }, 1, 0] } }
          }
        }
      ]) : Promise.resolve([])
  ]);


  const stats = globalStats[0] || (req.query.include_stats === 'true' ? { total: 0, active: 0, graduated: 0, suspended: 0 } : null);

  console.log(`[DEBUG] getStudents: Found ${students.length} students out of ${total} total`);

  // Calculate days present in backend to improve performance
  const weekendDaysSetting = await Setting.findOne({ key: 'weekend_days' });
  const weekendDays = weekendDaysSetting ? weekendDaysSetting.value : [0, 6];
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const processedStudents = students.map(student => {
    const startDate = new Date(student.enrollment_date || student.createdAt);
    startDate.setHours(0, 0, 0, 0);

    const timeDiff = today.getTime() - startDate.getTime();
    if (timeDiff < 0) {
      return { ...student, days_present: 0 };
    }

    const totalDays = Math.floor(timeDiff / (24 * 3600 * 1000)) + 1;
    const fullWeeks = Math.floor(totalDays / 7);
    const remainingDays = totalDays % 7;

    // Math-based calculation (Optimization Phase 2)
    let weekdaysCount = fullWeeks * (7 - weekendDays.length);

    // Check remaining days at the end of the range
    let tempDate = new Date(startDate);
    tempDate.setDate(tempDate.getDate() + (fullWeeks * 7));
    for (let i = 0; i < remainingDays; i++) {
      if (!weekendDays.includes(tempDate.getDay())) {
        weekdaysCount++;
      }
      tempDate.setDate(tempDate.getDate() + 1);
    }

    return {
      ...student,
      days_present: Math.max(0, weekdaysCount - (student.total_absences || 0))
    };
  });

  res.status(200).json({
    success: true,
    message: 'Students retrieved successfully',
    data: {
      students: processedStudents,
      stats,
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
  const query = { _id: req.params.id, org_id: req.org_id };

  if (req.user.role === ROLES.TEACHER) {
    const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
        errors: ['No student found within your authorized scope']
      });
    }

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

    query.class_id = { $in: teacherClassIds };
  }

  const student = await Student.findOne(query)
    .populate('user_id', 'username email personal_info is_active')
    .populate('class_id', 'class_name grade section academic_year')
    .lean();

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
  const studentQuery = { _id: studentId, org_id: req.org_id };

  if (req.user.role === ROLES.TEACHER) {
    const teacher = await Teacher.findOne({ user_id: req.user._id, org_id: req.org_id });
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Student not found',
        errors: ['No student found within your authorized scope']
      });
    }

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

    studentQuery.class_id = { $in: teacherClassIds };
  }

  const [student, absenceCount, absenceBySubject, feeSummary, recentFees] = await Promise.all([
    Student.findOne(studentQuery)
      .populate('user_id', 'username email personal_info is_active')
      .populate('class_id', 'class_name grade section academic_year')
      .lean(),
    Absence.countDocuments({
      student_id: studentId,
      org_id: req.org_id,
      status: 'approved'
    }).lean(),
    Absence.getAbsenceBySubject(studentId),
    Fee.getStudentFeesSummary(studentId),
    Fee.find({ student_id: studentId })
      .sort({ due_date: -1 })
      .limit(5)
      .lean()
  ]);

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student not found',
      errors: ['No student found with this ID or outside your authorized scope']
    });
  }

  const classId = student.class_id?._id || student.class_id;

  const [studentSubjects, classSubjects] = await Promise.all([
    StudentSubject.find({ student_id: studentId, org_id: req.org_id, status: 'enrolled' })
      .populate({
        path: 'class_subject_id',
        populate: [
          {
            path: 'subject_id',
            select: 'subject_name subject_code credits'
          },
          {
            path: 'class_id',
            select: 'class_name grade section'
          },
          {
            path: 'teachers.teacher_id',
            select: 'teacher_code'
          }
        ]
      }).lean(),
    ClassSubject.find({ class_id: classId, org_id: req.org_id, status: 'active' })
      .populate('subject_id', 'subject_name subject_code credits')
      .populate('class_id', 'class_name grade section')
      .populate('teachers.teacher_id', 'teacher_code')
      .lean()
  ]);


  res.status(200).json({
    success: true,
    message: 'Student details retrieved successfully',
    data: {
      student,
      subjects: classSubjects,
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
  const { user_id, class_id, student_code, parent_info, enrollment_date, subject_ids, whatsapp_notification_phone, payment_method } = req.body;

  const user = await User.findOne({ _id: user_id, org_id: req.org_id });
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

  const existingStudent = await Student.findOne({ user_id, org_id: req.org_id });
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
    org_id: req.org_id,
    class_id,
    student_code: generatedCode,
    parent_info,
    enrollment_date,
    whatsapp_notification_phone,
    payment_method: payment_method || 'monthly'
  });

  // Handle initial subject enrollment
  if (Array.isArray(subject_ids) && subject_ids.length > 0) {
    const studentSubjects = subject_ids.map(classSubjectId => ({
      student_id: student._id,
      org_id: req.org_id,
      class_subject_id: classSubjectId,
      status: 'enrolled'
    }));
    await StudentSubject.insertMany(studentSubjects);
  }

  await classExists.updateStudentCount();

  const populatedStudent = await Student.findOne({ _id: student._id, org_id: req.org_id })
    .populate('user_id', 'username email personal_info')
    .populate('class_id', 'class_name grade section');

  await logActivity(req, 'ENROLL', 'Student', populatedStudent, {
    student_code: generatedCode
  });

  res.status(201).json({
    success: true,
    message: 'Student created successfully',
    data: { student: populatedStudent }
  });
});

const updateStudent = asyncHandler(async (req, res) => {
  const {
    class_id,
    parent_info,
    academic_status,
    fee_status,
    whatsapp_notification_phone,
    first_name,
    last_name,
    email,
    phone,
    payment_method
  } = req.body;

  const student = await Student.findOne({ _id: req.params.id, org_id: req.org_id });
  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student not found',
      errors: ['No student found with this ID']
    });
  }

  // Update associated user if personal info is provided
  if (first_name || last_name || email || phone) {
    const user = await User.findOne({ _id: student.user_id, org_id: req.org_id });
    if (user) {
      if (email && email !== user.email) {
        const existingUser = await User.findOne({ email, org_id: req.org_id });
        if (existingUser) {
          return res.status(400).json({
            success: false,
            message: 'Email already exists',
            errors: ['Another user is already using this email']
          });
        }
        user.email = email;
      }

      if (first_name) user.personal_info.first_name = first_name;
      if (last_name) user.personal_info.last_name = last_name;

      if (phone) {
        if (!user.personal_info.phones) user.personal_info.phones = [];
        if (user.personal_info.phones.length > 0) {
          user.personal_info.phones[0].number = phone;
        } else {
          user.personal_info.phones.push({ number: phone, type: 'mobile' });
        }
      }

      await user.save({ validateBeforeSave: true });
    }
  }

  const oldClassId = student.class_id;
  const oldAcademicStatus = student.academic_status;

  if (class_id) {
    const classExists = await Class.findOne({ _id: class_id, org_id: req.org_id });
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
  if (whatsapp_notification_phone) {
    student.whatsapp_notification_phone = whatsapp_notification_phone;
  }
  if (payment_method) {
    student.payment_method = payment_method;
  }

  await student.save();

  const classChanged = class_id && (!oldClassId || class_id.toString() !== oldClassId.toString());
  const statusChanged = academic_status && academic_status !== oldAcademicStatus;

  if (classChanged || statusChanged) {
    const classIdsToUpdate = new Set();
    if (oldClassId) classIdsToUpdate.add(oldClassId.toString());
    if (student.class_id) classIdsToUpdate.add(student.class_id.toString());

    for (const cid of classIdsToUpdate) {
      const classDoc = await Class.findOne({ _id: cid, org_id: req.org_id });
      if (classDoc) await classDoc.updateStudentCount();
    }
  }

  const updatedStudent = await Student.findOne({ _id: student._id, org_id: req.org_id })
    .populate('user_id', 'username email personal_info')
    .populate('class_id', 'class_name grade section');

  await logActivity(req, 'UPDATE', 'Student', updatedStudent, {
    updatedFields: Object.keys(req.body)
  });

  res.status(200).json({
    success: true,
    message: 'Student updated successfully',
    data: { student: updatedStudent }
  });
});

const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ _id: req.params.id, org_id: req.org_id });

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student not found',
      errors: ['No student found with this ID']
    });
  }

  const classId = student.class_id;

  await Student.findOneAndDelete({ _id: req.params.id, org_id: req.org_id });

  const classDoc = await Class.findOne({ _id: classId, org_id: req.org_id });
  if (classDoc) {
    await classDoc.updateStudentCount();
  }

  res.status(200).json({
    success: true,
    message: 'Student deleted successfully',
    data: null
  });
});

const getHonorRoll = asyncHandler(async (req, res) => {
  const { type = 'grades', class_id, subject_id, limit = 10 } = req.query;

  let results = [];

  if (type === 'grades') {
    const pipeline = [
      { $match: { org_id: req.org_id } },
      {
        $lookup: {
          from: 'exams',
          localField: 'exam_id',
          foreignField: '_id',
          as: 'exam'
        }
      },
      { $unwind: '$exam' }
    ];

    if (subject_id) {
      pipeline.push({ $match: { 'exam.subject_id': new mongoose.Types.ObjectId(subject_id) } });
    }

    pipeline.push(
      {
        $group: {
          _id: '$student_id',
          averageScore: { $avg: { $multiply: [{ $divide: ['$score', '$totalPoints'] }, 100] } },
          examsCount: { $sum: 1 }
        }
      },
      { $sort: { averageScore: -1 } },
      { $limit: parseInt(limit) },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $lookup: {
          from: 'students',
          localField: 'user._id',
          foreignField: 'user_id',
          as: 'student'
        }
      },
      { $unwind: { path: '$student', preserveNullAndEmptyArrays: true } }
    );

    if (class_id) {
      pipeline.push({ $match: { 'student.class_id': new mongoose.Types.ObjectId(class_id) } });
    }

    pipeline.push({
      $project: {
        score: { $round: ['$averageScore', 1] },
        examsCount: 1,
        student_code: '$student.student_code',
        name: { $concat: ['$user.personal_info.first_name', ' ', '$user.personal_info.last_name'] },
        class_id: '$student.class_id'
      }
    });

    results = await ExamResult.aggregate(pipeline);
  } else if (type === 'attendance') {
    const studentMatch = { org_id: req.org_id };
    if (class_id) {
      studentMatch.class_id = new mongoose.Types.ObjectId(class_id);
    }

    const pipeline = [
      { $match: studentMatch },
      {
        $lookup: {
          from: 'absences',
          let: { studentId: '$_id' },
          pipeline: [
            { $match: { $expr: { $and: [{ $eq: ['$student_id', '$$studentId'] }, { $eq: ['$status', 'approved'] }] }, org_id: req.org_id } }
          ],
          as: 'absences'
        }
      },
      { $addFields: { absenceCount: { $size: '$absences' } } },
      { $sort: { absenceCount: 1, createdAt: 1 } },
      { $limit: parseInt(limit) },
      {
        $lookup: {
          from: 'users',
          localField: 'user_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          absenceCount: 1,
          student_code: 1,
          name: { $concat: ['$user.personal_info.first_name', ' ', '$user.personal_info.last_name'] },
          class_id: 1
        }
      }
    ];

    results = await Student.aggregate(pipeline);
  }

  res.status(200).json({
    success: true,
    data: results
  });
});

const requestStudentDeletion = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason) {
    return res.status(400).json({ success: false, message: 'Reason is required for deletion request' });
  }

  const student = await Student.findOne({ _id: req.params.id, org_id: req.org_id });
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  student.deletion_request = {
    status: 'pending',
    reason,
    requested_by: req.user._id,
    requested_at: new Date()
  };

  await student.save();

  // Notify all super_admins
  try {
    const superAdmins = await User.find({ role: ROLES.SUPER_ADMIN, org_id: req.org_id }).select('_id');
    const io = getIO();

    for (const admin of superAdmins) {
      const notificationData = {
        recipient: admin._id,
        sender: req.user._id,
        titleEn: 'New Student Deletion Request',
        titleAr: 'طلب حذف طالب جديد',
        messageEn: `A deletion request has been submitted for student ${student.student_code} by ${req.user.username}`,
        messageAr: `تم تقديم طلب حذف للطالب ${student.student_code} من قبل ${req.user.username}`,
        type: 'warning'
      };

      const notification = await Notification.create(notificationData);

      if (io) {
        io.to(`user_${admin._id.toString()}`).emit('new_notification', {
          ...notificationData,
          _id: notification._id,
          createdAt: notification.createdAt,
          is_read: false
        });
      }
    }
  } catch (error) {
    console.error('Failed to send deletion request notifications:', error);
  }

  await logActivity(req, 'DELETE_REQUEST', 'Student', student, { reason });

  res.status(200).json({
    success: true,
    message: 'Deletion request submitted successfully',
    data: student
  });
});

const handleStudentDeletionRequest = asyncHandler(async (req, res) => {
  const { action } = req.body; // 'approved' or 'rejected'
  if (!['approved', 'rejected'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Invalid action. Must be approved or rejected' });
  }

  const student = await Student.findOne({ _id: req.params.id, org_id: req.org_id });
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }

  if (action === 'rejected') {
    student.deletion_request.status = 'rejected';
    await student.save();

    // Notify the requester
    try {
      if (student.deletion_request.requested_by) {
        const io = getIO();
        const notificationData = {
          recipient: student.deletion_request.requested_by,
          sender: req.user._id,
          titleEn: 'Deletion Request Rejected',
          titleAr: 'تم رفض طلب الحذف',
          messageEn: `Your deletion request for student ${student.student_code} has been rejected`,
          messageAr: `تم رفض طلب الحذف للطالب ${student.student_code} الخاص بك`,
          type: 'error'
        };

        const notification = await Notification.create(notificationData);

        if (io) {
          io.to(`user_${student.deletion_request.requested_by.toString()}`).emit('new_notification', {
            ...notificationData,
            _id: notification._id,
            createdAt: notification.createdAt,
            is_read: false
          });
        }
      }
    } catch (error) {
      console.error('Failed to send deletion rejection notification:', error);
    }

    await logActivity(req, 'DELETE_REJECTED', 'Student', student);

    return res.status(200).json({
      success: true,
      message: 'Deletion request rejected',
      data: student
    });
  }

  // Approved - perform actual deletion
  const classId = student.class_id;
  const requestedBy = student.deletion_request.requested_by;
  const studentCode = student.student_code;

  await Student.findOneAndDelete({ _id: req.params.id, org_id: req.org_id });

  // Notify the requester of approval
  try {
    if (requestedBy) {
      const io = getIO();
      const notificationData = {
        recipient: requestedBy,
        sender: req.user._id,
        titleEn: 'Deletion Request Approved',
        titleAr: 'تمت الموافقة على طلب الحذف',
        messageEn: `Your deletion request for student ${studentCode} has been approved`,
        messageAr: `تمت الموافقة على طلب الحذف للطالب ${studentCode} الخاص بك`,
        type: 'success'
      };

      const notification = await Notification.create(notificationData);

      if (io) {
        io.to(`user_${requestedBy.toString()}`).emit('new_notification', {
          ...notificationData,
          _id: notification._id,
          createdAt: notification.createdAt,
          is_read: false
        });
      }
    }
  } catch (error) {
    console.error('Failed to send deletion approval notification:', error);
  }

  const classDoc = await Class.findById(classId);
  if (classDoc) {
    await classDoc.updateStudentCount();
  }

  await logActivity(req, 'DELETE_APPROVED', 'Student', student);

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
  deleteStudent,
  requestStudentDeletion,
  handleStudentDeletionRequest,
  getHonorRoll
};
