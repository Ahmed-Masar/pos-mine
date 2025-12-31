import { sendError } from '../utils/response.js';

export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  if (err.name === 'ValidationError') {
    const details = {};
    Object.keys(err.errors).forEach((key) => {
      details[key] = err.errors[key].message;
    });
    return sendError(res, 'Validation error', 'VALIDATION_ERROR', 422, details);
  }

  if (err.name === 'CastError') {
    return sendError(res, 'Invalid ID format', 'INVALID_ID', 400);
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return sendError(res, `${field} already exists`, 'DUPLICATE_ENTRY', 409);
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  const code = err.code || 'INTERNAL_ERROR';

  sendError(res, message, code, statusCode);
};

export const notFound = (req, res) => {
  sendError(res, `Route ${req.originalUrl} not found`, 'NOT_FOUND', 404);
};

