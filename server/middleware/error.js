const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} does not exist`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Something went wrong. Please try again.';
  let details = error.details || null;

  if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please sign in again.';
  }

  if (error.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = 'Image is too large. Please upload a file under 3 MB.';
  }

  if (typeof error.code === 'string' && error.code.startsWith('SQLITE_CONSTRAINT')) {
    statusCode = 409;
    message = 'This record conflicts with existing data.';
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      message = 'This record already exists.';
    }
  }

  if (error.code === '23505') {
    statusCode = 409;
    message = 'This record already exists.';
  } else if (error.code === '23503') {
    statusCode = 400;
    message = 'Referenced record does not exist.';
  } else if (error.code === '23514') {
    statusCode = 400;
    message = 'One or more values violate validation rules.';
  }

  if (statusCode >= 500) {
    console.error('[api] unhandled error:', error);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { errors: details } : {}),
  });
}

module.exports = { notFound, errorHandler };
