const jwt = require('jsonwebtoken');
const { User, Student, Teacher } = require('../models');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { ROLES, JWT_EXPIRE } = require('../config/constants');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: JWT_EXPIRE
  });
};

const register = asyncHandler(async (req, res) => {
  const { username, email, password, role, personal_info } = req.body;

  const existingUser = await User.findOne({
    $or: [{ email }, { username }]
  });

  if (existingUser) {
    return res.status(400).json({
      success: false,
      message: 'User already exists',
      errors: [existingUser.email === email ? 'Email already in use' : 'Username already taken']
    });
  }

  const userRole = role && [ROLES.ADMIN, ROLES.TEACHER, ROLES.STUDENT].includes(role) 
    ? role 
    : ROLES.STUDENT;

  const user = await User.create({
    username,
    email,
    password,
    role: userRole,
    personal_info
  });

  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: user.toJSON(),
      token
    }
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials',
      errors: ['Email or password is incorrect']
    });
  }

  if (!user.is_active) {
    return res.status(401).json({
      success: false,
      message: 'Account deactivated',
      errors: ['Your account has been deactivated. Please contact admin.']
    });
  }

  const isMatch = await user.matchPassword(password);

  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials',
      errors: ['Email or password is incorrect']
    });
  }

  user.last_login = new Date();
  await user.save({ validateBeforeSave: false });

  const token = generateToken(user._id);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: user.toJSON(),
      token
    }
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  let additionalData = {};

  if (user.role === ROLES.STUDENT) {
    const student = await Student.findOne({ user_id: user._id })
      .populate('class_id', 'class_name grade section academic_year');
    if (student) {
      additionalData.student = student;
    }
  } else if (user.role === ROLES.TEACHER) {
    const teacher = await Teacher.findOne({ user_id: user._id })
      .populate('subjects', 'subject_name subject_code');
    if (teacher) {
      additionalData.teacher = teacher;
    }
  }

  res.status(200).json({
    success: true,
    message: 'User profile retrieved',
    data: {
      user: user.toJSON(),
      ...additionalData
    }
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['personal_info'];
  const updates = {};

  Object.keys(req.body).forEach(key => {
    if (allowedFields.includes(key)) {
      updates[key] = req.body[key];
    }
  });

  const user = await User.findByIdAndUpdate(
    req.user._id,
    updates,
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user }
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Missing required fields',
      errors: ['Current password and new password are required']
    });
  }

  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Invalid password',
      errors: ['Current password is incorrect']
    });
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
    data: null
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword
};
