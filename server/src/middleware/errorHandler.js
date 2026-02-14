const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  logger.error(`${err.name}: ${err.message}`, { stack: err.stack, url: req.originalUrl, method: req.method });

  if (err.name === 'CastError') {
    const message = 'Resource not found';
    return res.status(404).json({
      success: false,
      message,
      errors: [`Invalid ${err.path}: ${err.value}`]
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    const message = `Duplicate field value: ${field}`;
    return res.status(400).json({
      success: false,
      message,
      errors: [`${field} '${value}' already exists`]
    });
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(val => val.message);
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
      errors: ['Please log in again']
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired',
      errors: ['Please log in again']
    });
  }

  // Send response
  if (process.env.NODE_ENV === 'production') {
    // In production, don't leak error details
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.isOperational ? error.message : 'Something went wrong!',
      errors: error.isOperational ? [error.message] : ['Internal server error']
    });
  } else {
    // In development, show details
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Server Error',
      errors: [error.message || 'Internal server error'],
      stack: err.stack
    });
  }
};

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = {
  errorHandler,
  AppError,
  asyncHandler
};