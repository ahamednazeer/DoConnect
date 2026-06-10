const errorHandler = (err, req, res, next) => {
  console.error(err);

  // Validation errors (Joi or express-validator)
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: {
        code: 400,
        message: 'Validation failed',
        details: Object.keys(err.errors).map(key => ({
          field: key,
          message: err.errors[key].message
        }))
      }
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      error: {
        code: 401,
        message: 'Invalid token'
      }
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: {
        code: 401,
        message: 'Token expired'
      }
    });
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(409).json({
      error: {
        code: 409,
        message: 'Duplicate entry',
        details: [{ field, message: 'Already exists' }]
      }
    });
  }

  // Custom application errors
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      error: {
        code: err.statusCode,
        message: err.message
      }
    });
  }

  // Default error
  res.status(500).json({
    error: {
      code: 500,
      message: 'Internal server error'
    }
  });
};

module.exports = errorHandler;
