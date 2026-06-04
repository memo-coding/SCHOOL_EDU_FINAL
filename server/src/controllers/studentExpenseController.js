const mongoose = require('mongoose');
const { StudentExpense, Student, User } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { PAGINATION } = require('../config/constants');

const getStudentExpenses = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || PAGINATION.DEFAULT_PAGE;
  const limit = Math.min(parseInt(req.query.limit) || PAGINATION.DEFAULT_LIMIT, PAGINATION.MAX_LIMIT);
  const skip = (page - 1) * limit;

  const filter = { org_id: req.org_id };

  if (req.query.student_id) {
    filter.student_id = new mongoose.Types.ObjectId(req.query.student_id);
  }
  if (req.query.expense_type) {
    filter.expense_type = req.query.expense_type;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.date_from || req.query.date_to) {
    filter.date = {};
    if (req.query.date_from) filter.date.$gte = new Date(req.query.date_from);
    if (req.query.date_to) filter.date.$lte = new Date(req.query.date_to);
  }

  const [expenses, total] = await Promise.all([
    StudentExpense.find(filter)
      .populate({
        path: 'student_id',
        select: 'student_code',
        populate: {
          path: 'user_id',
          select: 'personal_info'
        }
      })
      .populate('created_by', 'personal_info')
      .skip(skip)
      .limit(limit)
      .sort({ date: -1, createdAt: -1 })
      .lean(),
    StudentExpense.countDocuments(filter)
  ]);

  const summary = await StudentExpense.aggregate([
    { $match: { org_id: new mongoose.Types.ObjectId(req.org_id) } },
    {
      $group: {
        _id: '$status',
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: { expenses, summary, pagination: { current_page: page, total_pages: Math.ceil(total / limit), total_records: total, per_page: limit } }
  });
});

const createStudentExpense = asyncHandler(async (req, res) => {
  const { student_id, expense_type, amount, description, date, notes } = req.body;

  const student = await Student.findOne({ _id: student_id, org_id: req.org_id });
  if (!student) {
    throw new AppError('Student not found', 404);
  }

  const expense = await StudentExpense.create({
    student_id,
    org_id: req.org_id,
    expense_type,
    amount,
    description,
    date: date || Date.now(),
    created_by: req.user._id,
    notes
  });

  const populated = await StudentExpense.findOne({ _id: expense._id })
    .populate({
      path: 'student_id',
      select: 'student_code',
      populate: { path: 'user_id', select: 'personal_info' }
    })
    .populate('created_by', 'personal_info');

  res.status(201).json({
    success: true,
    data: populated
  });
});

const updateStudentExpense = asyncHandler(async (req, res) => {
  const { amount, expense_type, description, date, status, paid_amount, notes } = req.body;

  const expense = await StudentExpense.findOne({ _id: req.params.id, org_id: req.org_id });
  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  if (amount !== undefined) expense.amount = amount;
  if (expense_type) expense.expense_type = expense_type;
  if (description !== undefined) expense.description = description;
  if (date) expense.date = date;
  if (status) expense.status = status;
  if (paid_amount !== undefined) expense.paid_amount = paid_amount;
  if (notes !== undefined) expense.notes = notes;

  await expense.save();

  const populated = await StudentExpense.findOne({ _id: expense._id })
    .populate({
      path: 'student_id',
      select: 'student_code',
      populate: { path: 'user_id', select: 'personal_info' }
    })
    .populate('created_by', 'personal_info');

  res.status(200).json({
    success: true,
    data: populated
  });
});

const deleteStudentExpense = asyncHandler(async (req, res) => {
  const expense = await StudentExpense.findOne({ _id: req.params.id, org_id: req.org_id });
  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  await StudentExpense.findOneAndDelete({ _id: req.params.id, org_id: req.org_id });

  res.status(200).json({
    success: true,
    message: 'Expense deleted successfully'
  });
});

const getStudentExpensesSummary = asyncHandler(async (req, res) => {
  const { student_id } = req.params;

  const summary = await StudentExpense.aggregate([
    { $match: { student_id: new mongoose.Types.ObjectId(student_id), org_id: new mongoose.Types.ObjectId(req.org_id) } },
    {
      $group: {
        _id: '$status',
        total_amount: { $sum: '$amount' },
        total_paid: { $sum: '$paid_amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  const totalExpenses = await StudentExpense.aggregate([
    { $match: { student_id: new mongoose.Types.ObjectId(student_id), org_id: new mongoose.Types.ObjectId(req.org_id) } },
    {
      $group: {
        _id: null,
        total: { $sum: '$amount' },
        totalPaid: { $sum: '$paid_amount' },
        count: { $sum: 1 }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: {
      by_status: summary,
      total: totalExpenses[0]?.total || 0,
      total_paid: totalExpenses[0]?.totalPaid || 0,
      total_due: (totalExpenses[0]?.total || 0) - (totalExpenses[0]?.totalPaid || 0)
    }
  });
});

module.exports = {
  getStudentExpenses,
  createStudentExpense,
  updateStudentExpense,
  deleteStudentExpense,
  getStudentExpensesSummary
};
