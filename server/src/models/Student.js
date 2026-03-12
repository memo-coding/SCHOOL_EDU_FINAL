const mongoose = require('mongoose');

const parentDetailSchema = new mongoose.Schema({
  name: { type: String, trim: true },
  phone: { type: String, trim: true },
  email: { type: String, trim: true, lowercase: true },
  occupation: { type: String, trim: true }
}, { _id: false });

const guardianSchema = new mongoose.Schema({
  name: { type: String, trim: true },
  phone: { type: String, trim: true },
  email: { type: String, trim: true, lowercase: true },
  relation: { type: String, trim: true }
}, { _id: false });

const parentInfoSchema = new mongoose.Schema({
  father: parentDetailSchema,
  mother: parentDetailSchema,
  guardian: guardianSchema
}, { _id: false });

const studentSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference is required'],
    unique: true
  },
  student_code: {
    type: String,
    required: [true, 'Student code is required'],
    unique: true,
    trim: true,
    uppercase: true
  },
  class_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class'
  },
  org_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  enrollment_date: {
    type: Date,
    default: Date.now
  },
  whatsapp_notification_phone: {
    type: String,
    trim: true,
    required: [true, 'Parent WhatsApp phone is required for notifications']
  },
  parent_info: parentInfoSchema,
  academic_status: {
    type: String,
    enum: ['active', 'transferred', 'graduated', 'suspended'],
    default: 'active'
  },
  fee_status: {
    type: String,
    enum: ['paid', 'pending', 'overdue', 'partial'],
    default: 'overdue'
  },
  payment_method: {
    type: String,
    enum: ['monthly', 'per_session'],
    default: 'monthly'
  },
  deletion_request: {
    status: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none'
    },
    reason: String,
    requested_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    requested_at: Date
  },
  purchased_products: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

studentSchema.index({ class_id: 1 });
studentSchema.index({ academic_status: 1 });
studentSchema.index({ fee_status: 1 });

studentSchema.virtual('absences', {
  ref: 'Absence',
  localField: '_id',
  foreignField: 'student_id'
});

studentSchema.virtual('fees', {
  ref: 'Fee',
  localField: '_id',
  foreignField: 'student_id'
});

studentSchema.statics.generateStudentCode = async function () {
  const Counter = mongoose.model('Counter');
  const year = new Date().getFullYear().toString().slice(-2);

  const counter = await Counter.findOneAndUpdate(
    { _id: 'student_code' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  return `STU${year}${counter.seq.toString().padStart(5, '0')}`;
};

module.exports = mongoose.model('Student', studentSchema);
