const mongoose = require('mongoose');

const studentExpenseSchema = new mongoose.Schema({
  student_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student is required']
  },
  org_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  expense_type: {
    type: String,
    enum: ['supplies', 'activities', 'uniform', 'books', 'transportation', 'medical', 'other'],
    required: [true, 'Expense type is required']
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative']
  },
  description: {
    type: String,
    trim: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'cancelled'],
    default: 'pending'
  },
  paid_amount: {
    type: Number,
    default: 0,
    min: [0, 'Paid amount cannot be negative']
  },
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Creator is required']
  },
  notes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

studentExpenseSchema.index({ student_id: 1, org_id: 1 });
studentExpenseSchema.index({ status: 1 });
studentExpenseSchema.index({ date: -1 });

module.exports = mongoose.model('StudentExpense', studentExpenseSchema);
