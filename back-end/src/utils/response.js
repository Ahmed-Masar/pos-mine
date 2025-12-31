export const sendSuccess = (res, data, statusCode = 200) => {
  const response = {
    success: true,
    data,
  };
  res.status(statusCode).json(response);
};

export const sendError = (res, message, code = 'ERROR', statusCode = 400, details = null) => {
  const response = {
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
    },
  };
  res.status(statusCode).json(response);
};

export const sendValidationError = (res, details) => {
  sendError(res, 'Validation error occurred', 'VALIDATION_ERROR', 422, details);
};

