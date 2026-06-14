const mongoose = require('mongoose');
const { Fee, Student, Class, Shift, User } = require('../models');
const logActivity = require('../utils/activityLogger');
const logger = require('../utils/logger');
const { asyncHandler } = require('../middleware/errorHandler');
const { PAGINATION } = require('../config/constants');
const { sendFeeCreationAlert, sendFeePaymentAlert } = require('../utils/whatsapp');


const getFees = asyncHandler(async (req, res, next) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = { org_id: req.org_id };

  if (req.query.student_id) {
    filter.student_id = req.query.student_id;
  }
  if (req.query.academic_year) {
    filter.academic_year = req.query.academic_year;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.fee_type) {
    filter.fee_type = req.query.fee_type;
  }

  // OPTIMIZED: Added lean() for faster query
  const [fees, total] = await Promise.all([
    Fee.find(filter)
      .populate({
        path: 'student_id',
        populate: {
          path: 'user_id',
          select: 'personal_info'
        }
      })
      .populate('created_by', 'personal_info')
      .skip(skip)
      .limit(limit)
      .sort({ due_date: -1 })
      .lean(),
    Fee.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    message: 'Fees retrieved successfully',
    data: {
      fees,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(total / limit),
        total_records: total,
        per_page: limit
      }
    }
  });
});

const getMyFees = asyncHandler(async (req, res, next) => {
  // Find the student profile linked to the authenticated user
  const student = await Student.findOne({ user_id: req.user._id, org_id: req.org_id }).lean();
  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student profile not found',
      errors: ['No student profile linked to this account']
    });
  }

  const fees = await Fee.find({ student_id: student._id, org_id: req.org_id })
    .populate('created_by', 'personal_info')
    .sort({ due_date: -1 })
    .lean();

  res.status(200).json({
    success: true,
    message: 'Fees retrieved successfully',
    data: fees
  });
});

const getStudentFees = asyncHandler(async (req, res, next) => {
  const { student_id } = req.params;

  // OPTIMIZED: Parallel fetch with Promise.all and lean()
  const [student, fees, summary] = await Promise.all([
    Student.findOne({ _id: student_id, org_id: req.org_id })
      .populate('user_id', 'personal_info email')
      .populate('class_id', 'class_name grade section')
      .lean(),
    Fee.find({ student_id, org_id: req.org_id })
      .populate('created_by', 'personal_info')
      .sort({ due_date: -1 })
      .lean(),
    Fee.getStudentFeesSummary(new mongoose.Types.ObjectId(student_id))
  ]);

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student not found',
      errors: ['No student found with this ID']
    });
  }

  const totalAmount = fees.reduce((sum, fee) => sum + fee.amount, 0);
  const totalPaid = fees.reduce((sum, fee) => sum + fee.paid_amount, 0);
  const totalDue = totalAmount - totalPaid;

  res.status(200).json({
    success: true,
    message: 'Student fees retrieved successfully',
    data: {
      student,
      fees,
      summary: {
        by_status: summary,
        total_amount: totalAmount,
        total_paid: totalPaid,
        total_due: totalDue
      }
    }
  });
});

const createFee = asyncHandler(async (req, res, next) => {
  const {
    student_id,
    academic_year,
    term,
    fee_type,
    amount,
    due_date,
    description,
    notes
  } = req.body;

  const student = await Student.findOne({ _id: student_id, org_id: req.org_id });
  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student not found',
      errors: ['Student does not exist']
    });
  }

  const fee = await Fee.create({
    student_id,
    org_id: req.org_id,
    academic_year,
    term,
    fee_type,
    amount,
    due_date,
    description,
    notes,
    created_by: req.user._id
  });

  await updateStudentFeeStatus(student_id, req.org_id);

  const populatedFee = await Fee.findOne({ _id: fee._id, org_id: req.org_id })
    .populate({
      path: 'student_id',
      populate: {
        path: 'user_id',
        select: 'personal_info'
      }
    })
    .populate('created_by', 'personal_info');

  // TRIGGER WHATSAPP ALERT
  if (populatedFee.student_id?.whatsapp_notification_phone) {
    const studentName = `${populatedFee.student_id.user_id.personal_info.first_name} ${populatedFee.student_id.user_id.personal_info.last_name}`;
    const dueDateFormatted = new Date(populatedFee.due_date).toLocaleDateString('ar-EG');

    sendFeeCreationAlert(
      populatedFee.student_id.whatsapp_notification_phone,
      studentName,
      populatedFee.amount,
      populatedFee.fee_type,
      dueDateFormatted
    ).catch(err => logger.error('[WHATSAPP-ERROR] Failed to send fee creation alert:', err));
  }

  res.status(201).json({
    success: true,
    message: 'Fee created successfully',
    data: { fee: populatedFee }
  });
});

const recordPayment = asyncHandler(async (req, res, next) => {
  const { fee_id, amount, payment_method, transaction_id, notes } = req.body;

  const fee = await Fee.findOne({ _id: fee_id, org_id: req.org_id });
  if (!fee) {
    return res.status(404).json({
      success: false,
      message: 'Fee not found',
      errors: ['Fee does not exist']
    });
  }

  if (fee.status === 'cancelled') {
    return res.status(400).json({
      success: false,
      message: 'Cannot record payment',
      errors: ['This fee has been cancelled']
    });
  }

  const remainingAmount = fee.amount - fee.paid_amount;
  if (amount > remainingAmount) {
    return res.status(400).json({
      success: false,
      message: 'Invalid payment amount',
      errors: [`Payment amount exceeds remaining balance of ${remainingAmount}`]
    });
  }

  await fee.addPayment({
    amount,
    payment_method,
    transaction_id,
    received_by: req.user._id,
    notes
  });

  await fee.save();

  // Update Shift if exists
  const shift = await Shift.findOne({
    employee_id: req.user._id,
    org_id: req.org_id,
    status: 'OPEN'
  });

  if (shift) {
    if (payment_method === 'cash') {
      shift.cash_collected += amount;
    } else if (payment_method === 'bank_transfer') {
      shift.bank_transfer_collected += amount;
    } else if (['mobile_wallet', 'vodafone_cash', 'fawry'].includes(payment_method)) {
      shift.mobile_wallet_collected += amount;
    }
    await shift.save();
  }

  // Log Activity
  await logActivity(req, 'RECORD_PAYMENT', 'Fee', fee, {
    amount,
    payment_method,
    shift_id: shift ? shift._id : undefined
  });

  await updateStudentFeeStatus(fee.student_id, req.org_id);

  const updatedFee = await Fee.findOne({ _id: fee._id, org_id: req.org_id })
    .populate({
      path: 'student_id',
      populate: {
        path: 'user_id',
        select: 'personal_info'
      }
    })
    .populate('created_by', 'personal_info')
    .populate('payments.received_by', 'personal_info');

  // TRIGGER WHATSAPP ALERT
  if (updatedFee.student_id?.whatsapp_notification_phone) {
    const studentName = `${updatedFee.student_id.user_id.personal_info.first_name} ${updatedFee.student_id.user_id.personal_info.last_name}`;

    sendFeePaymentAlert(
      updatedFee.student_id.whatsapp_notification_phone,
      studentName,
      amount,
      updatedFee.fee_type
    ).catch(err => logger.error('[WHATSAPP-ERROR] Failed to send fee payment alert:', err));
  }

  res.status(200).json({
    success: true,
    message: 'Payment recorded successfully',
    data: { fee: updatedFee }
  });
});

const getClassFeeReport = asyncHandler(async (req, res, next) => {
  const { class_id } = req.params;
  const { academic_year } = req.query;

  const classDoc = await Class.findOne({ _id: class_id, org_id: req.org_id });
  if (!classDoc) {
    return res.status(404).json({
      success: false,
      message: 'Class not found',
      errors: ['Class does not exist']
    });
  }

  const year = academic_year || classDoc.academic_year;

  const report = await Fee.getClassFeeReport(
    new mongoose.Types.ObjectId(class_id),
    year
  );

  // OPTIMIZED: Single aggregation instead of N+1 queries
  const studentFees = await Student.aggregate([
    { $match: { class_id: new mongoose.Types.ObjectId(class_id), org_id: req.org_id } },
    {
      $lookup: {
        from: 'users',
        localField: 'user_id',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'fees',
        let: { studentId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$student_id', '$$studentId'] },
                  { $eq: ['$academic_year', year] }
                ]
              },
              org_id: req.org_id
            }
          }
        ],
        as: 'fees'
      }
    },
    {
      $project: {
        student: {
          _id: '$_id',
          student_code: '$student_code',
          name: {
            $cond: {
              if: '$user',
              then: {
                $concat: [
                  { $ifNull: ['$user.personal_info.first_name', ''] },
                  ' ',
                  { $ifNull: ['$user.personal_info.last_name', ''] }
                ]
              },
              else: 'Unknown'
            }
          }
        },
        total_amount: { $sum: '$fees.amount' },
        total_paid: { $sum: '$fees.paid_amount' },
        balance: {
          $subtract: [
            { $sum: '$fees.amount' },
            { $sum: '$fees.paid_amount' }
          ]
        },
        fee_status: '$fee_status'
      }
    }
  ]);

  res.status(200).json({
    success: true,
    message: 'Class fee report retrieved successfully',
    data: {
      class: {
        _id: classDoc._id,
        class_name: classDoc.class_name,
        grade: classDoc.grade,
        section: classDoc.section
      },
      academic_year: year,
      summary: report,
      students: studentFees
    }
  });
});

const updateFee = asyncHandler(async (req, res, next) => {
  const { amount, due_date, description, notes, status } = req.body;

  const fee = await Fee.findOne({ _id: req.params.id, org_id: req.org_id });
  if (!fee) {
    return res.status(404).json({
      success: false,
      message: 'Fee not found',
      errors: ['No fee found with this ID']
    });
  }

  if (fee.paid_amount > 0 && amount && amount < fee.paid_amount) {
    return res.status(400).json({
      success: false,
      message: 'Invalid amount',
      errors: ['New amount cannot be less than already paid amount']
    });
  }

  if (amount !== undefined) fee.amount = amount;
  if (due_date) fee.due_date = due_date;
  if (description !== undefined) fee.description = description;
  if (notes !== undefined) fee.notes = notes;
  if (status) fee.status = status;

  await fee.save();

  await updateStudentFeeStatus(fee.student_id, req.org_id);

  const updatedFee = await Fee.findOne({ _id: fee._id, org_id: req.org_id })
    .populate({
      path: 'student_id',
      populate: {
        path: 'user_id',
        select: 'personal_info'
      }
    })
    .populate('created_by', 'personal_info');

  res.status(200).json({
    success: true,
    message: 'Fee updated successfully',
    data: { fee: updatedFee }
  });
});

const deleteFee = asyncHandler(async (req, res, next) => {
  const fee = await Fee.findOne({ _id: req.params.id, org_id: req.org_id });

  if (!fee) {
    return res.status(404).json({
      success: false,
      message: 'Fee not found',
      errors: ['No fee found with this ID']
    });
  }

  if (fee.paid_amount > 0) {
    return res.status(400).json({
      success: false,
      message: 'Cannot delete fee',
      errors: ['Cannot delete a fee with recorded payments. Cancel it instead.']
    });
  }

  const studentId = fee.student_id;

  await Fee.findOneAndDelete({ _id: req.params.id, org_id: req.org_id });

  await updateStudentFeeStatus(studentId, req.org_id);

  res.status(200).json({
    success: true,
    message: 'Fee deleted successfully',
    data: null
  });
});

async function updateStudentFeeStatus(studentId, org_id) {
  const now = new Date();
  const fees = await Fee.find({
    student_id: studentId,
    org_id,
    status: { $ne: 'cancelled' },
    due_date: { $lte: now }
  });

  let newStatus = 'paid';

  for (const fee of fees) {
    if (fee.status === 'overdue') {
      newStatus = 'overdue';
      break;
    } else if (fee.status === 'partial') {
      newStatus = 'partial';
    } else if (fee.status === 'pending' && newStatus !== 'partial') {
      newStatus = 'pending';
    }
  }

  await Student.findOneAndUpdate({ _id: studentId, org_id }, { fee_status: newStatus });
}

const requestManualPaymentApproval = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { sender_phone, sender_name, payment_method, notes } = req.body;

  const fee = await Fee.findOne({ _id: id, org_id: req.org_id });

  if (!fee) {
    return res.status(404).json({
      success: false,
      message: 'Fee not found',
      errors: ['No fee found with this ID']
    });
  }

  if (fee.status === 'paid' || fee.status === 'cancelled') {
    return res.status(400).json({
      success: false,
      message: 'Cannot request approval',
      errors: [`This fee is already ${fee.status}`]
    });
  }

  // If vodafone_cash, bank_transfer, or no method, enforce screenshot and sender info
  if (payment_method === 'vodafone_cash' || payment_method === 'bank_transfer' || !payment_method) {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Screenshot upload is required for manual payment',
        errors: ['Screenshot file is required']
      });
    }
    if (!sender_phone || !sender_name) {
      return res.status(400).json({
        success: false,
        message: 'Sender phone number and name are required',
        errors: ['Sender phone and name are required']
      });
    }
  }

  fee.status = 'pending_approval';
  fee.payment_method = payment_method || 'vodafone_cash';
  fee.sender_phone = sender_phone;
  fee.sender_name = sender_name;
  if (req.file) {
    fee.screenshot_image = `/uploads/receipts/${req.file.filename}`;
  }
  
  const methodLabel = payment_method === 'bank_transfer' ? 'Bank Transfer' : 'Vodafone Cash';
  fee.notes = `${fee.notes ? fee.notes + '\n' : ''}Manual ${methodLabel} Request: Sender Account "${sender_phone}", Name "${sender_name}". ${notes || ''}`;
  
  await fee.save();

  res.status(200).json({
    success: true,
    message: 'Manual payment request submitted successfully',
    data: fee
  });
});

const approveManualPayment = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { notes } = req.body;

  const fee = await Fee.findOne({ _id: id, org_id: req.org_id });
  if (!fee) {
    return res.status(404).json({
      success: false,
      message: 'Fee not found',
      errors: ['No fee found with this ID']
    });
  }

  if (fee.status !== 'pending_approval') {
    return res.status(400).json({
      success: false,
      message: 'Fee is not pending approval',
      errors: ['Fee status is not pending_approval']
    });
  }

  const amountToPay = fee.amount - fee.paid_amount;

  await fee.addPayment({
    amount: amountToPay,
    payment_method: fee.payment_method || 'vodafone_cash',
    transaction_id: fee.sender_phone,
    received_by: req.user._id,
    notes: `Approved manual payment. ${notes || ''}`
  });

  fee.status = 'paid';
  await fee.save();

  // Update Shift if exists
  const shift = await Shift.findOne({
    employee_id: req.user._id,
    org_id: req.org_id,
    status: 'OPEN'
  });

  if (shift) {
    if (fee.payment_method === 'cash') {
      shift.cash_collected += amountToPay;
    } else if (fee.payment_method === 'bank_transfer') {
      shift.bank_transfer_collected += amountToPay;
    } else if (['mobile_wallet', 'vodafone_cash', 'fawry'].includes(fee.payment_method)) {
      shift.mobile_wallet_collected += amountToPay;
    }
    await shift.save();
  }

  await logActivity(req, 'RECORD_PAYMENT', 'Fee', fee, {
    amount: amountToPay,
    payment_method: fee.payment_method,
    shift_id: shift ? shift._id : undefined
  });

  await updateStudentFeeStatus(fee.student_id, req.org_id);

  res.status(200).json({
    success: true,
    message: 'Manual payment request approved successfully',
    data: fee
  });
});

const rejectManualPayment = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { rejection_reason } = req.body;

  const fee = await Fee.findOne({ _id: id, org_id: req.org_id });
  if (!fee) {
    return res.status(404).json({
      success: false,
      message: 'Fee not found',
      errors: ['No fee found with this ID']
    });
  }

  if (fee.status !== 'pending_approval') {
    return res.status(400).json({
      success: false,
      message: 'Fee is not pending approval',
      errors: ['Fee status is not pending_approval']
    });
  }

  const now = new Date();
  if (now > fee.due_date) {
    fee.status = 'overdue';
  } else {
    fee.status = 'pending';
  }

  fee.rejection_reason = rejection_reason || 'Rejected by admin';
  fee.notes = `${fee.notes ? fee.notes + '\n' : ''}Vodafone Cash transfer rejected by admin. Reason: ${rejection_reason || 'None'}`;
  
  await fee.save();

  await logActivity(req, 'REJECT_MANUAL_PAYMENT', 'Fee', fee, {
    rejection_reason
  });

  await updateStudentFeeStatus(fee.student_id, req.org_id);

  res.status(200).json({
    success: true,
    message: 'Manual payment request rejected successfully',
    data: fee
  });
});

const getApprovals = asyncHandler(async (req, res, next) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = { org_id: req.org_id };

  // Status filter: pending_approval for pending, or processed ones
  if (req.query.fee_status) {
    filter.status = req.query.fee_status;
    if (req.query.status !== 'pending') {
      filter.sender_phone = { $exists: true, $ne: '' };
    }
  } else if (req.query.status === 'processed') {
    filter.status = { $in: ['paid', 'pending', 'overdue'] };
    filter.sender_phone = { $exists: true, $ne: '' };
  } else {
    filter.status = 'pending_approval';
  }

  if (req.query.search) {
    const students = await Student.find({
      org_id: req.org_id,
      $or: [
        { student_code: { $regex: req.query.search, $options: 'i' } }
      ]
    }).select('_id').lean();

    const studentIds = students.map(s => s._id);

    const users = await User.find({
      org_id: req.org_id,
      $or: [
        { 'personal_info.first_name': { $regex: req.query.search, $options: 'i' } },
        { 'personal_info.last_name': { $regex: req.query.search, $options: 'i' } }
      ]
    }).select('_id').lean();

    const userStudentMap = await Student.find({
      org_id: req.org_id,
      user_id: { $in: users.map(u => u._id) }
    }).select('_id').lean();

    filter.student_id = {
      $in: [...studentIds, ...userStudentMap.map(s => s._id)]
    };
  }

  // Payment method filter
  if (req.query.payment_method) {
    filter.payment_method = req.query.payment_method;
  }

  // Fee type filter
  if (req.query.fee_type) {
    filter.fee_type = req.query.fee_type;
  }

  // Date range filter
  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) {
      filter.createdAt.$gte = new Date(req.query.startDate);
    }
    if (req.query.endDate) {
      const end = new Date(req.query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const [approvals, total] = await Promise.all([
    Fee.find(filter)
      .populate({
        path: 'student_id',
        populate: {
          path: 'user_id',
          select: 'personal_info email'
        }
      })
      .populate('created_by', 'personal_info')
      .skip(skip)
      .limit(limit)
      .sort({ updatedAt: -1 })
      .lean(),
    Fee.countDocuments(filter)
  ]);

  // Enhance with rejection info for rejected ones
  const enhanced = approvals.map(a => ({
    ...a,
    student_name: a.student_id?.user_id?.personal_info
      ? `${a.student_id.user_id.personal_info.first_name} ${a.student_id.user_id.personal_info.last_name}`
      : 'Unknown',
    student_code: a.student_id?.student_code || '',
  }));

  res.status(200).json({
    success: true,
    data: {
      approvals: enhanced,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(total / limit),
        total_records: total,
        per_page: limit
      }
    }
  });
});

const getPaymentHistory = asyncHandler(async (req, res, next) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const match = { org_id: req.org_id, 'payments.0': { $exists: true } };

  if (req.query.search) {
    const students = await Student.find({
      org_id: req.org_id,
      $or: [
        { student_code: { $regex: req.query.search, $options: 'i' } }
      ]
    }).select('_id').lean();
    const studentIds = students.map(s => s._id);

    const users = await User.find({
      org_id: req.org_id,
      $or: [
        { 'personal_info.first_name': { $regex: req.query.search, $options: 'i' } },
        { 'personal_info.last_name': { $regex: req.query.search, $options: 'i' } }
      ]
    }).select('_id').lean();

    const userStudentMap = await Student.find({
      org_id: req.org_id,
      user_id: { $in: users.map(u => u._id) }
    }).select('_id').lean();

    match.student_id = { $in: [...studentIds, ...userStudentMap.map(s => s._id)] };
  }

  if (req.query.status) {
    match.status = req.query.status;
  }
  if (req.query.fee_type) {
    match.fee_type = req.query.fee_type;
  }

  const pipeline = [
    { $match: match },
    { $unwind: '$payments' },
    { $lookup: { from: 'students', localField: 'student_id', foreignField: '_id', as: 'student' } },
    { $unwind: { path: '$student', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'users', localField: 'student.user_id', foreignField: '_id', as: 'studentUser' } },
    { $unwind: { path: '$studentUser', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        fee_id: '$_id',
        fee_type: 1,
        fee_amount: '$amount',
        due_date: 1,
        status: 1,
        payment_amount: '$payments.amount',
        payment_date: '$payments.payment_date',
        payment_method: '$payments.payment_method',
        transaction_id: '$payments.transaction_id',
        payment_notes: '$payments.notes',
        sender_phone: 1,
        sender_name: 1,
        screenshot_image: 1,
        student_id: 1,
        student_name: {
          $concat: [
            { $ifNull: ['$studentUser.personal_info.first_name', ''] },
            ' ',
            { $ifNull: ['$studentUser.personal_info.last_name', ''] }
          ]
        },
        student_code: '$student.student_code',
        student_class: '$student.class_id'
      }
    },
    { $sort: { payment_date: -1 } },
    { $skip: skip },
    { $limit: limit }
  ];

  const countPipeline = [
    { $match: match },
    { $unwind: '$payments' },
    { $count: 'total' }
  ];

  const [records, countResult] = await Promise.all([
    Fee.aggregate(pipeline),
    Fee.aggregate(countPipeline)
  ]);

  const total = countResult[0]?.total || 0;

  res.status(200).json({
    success: true,
    data: {
      records,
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
  getFees,
  getMyFees,
  getStudentFees,
  createFee,
  recordPayment,
  getClassFeeReport,
  updateFee,
  deleteFee,
  updateStudentFeeStatus,
  requestManualPaymentApproval,
  approveManualPayment,
  rejectManualPayment,
  getApprovals,
  getPaymentHistory
};
