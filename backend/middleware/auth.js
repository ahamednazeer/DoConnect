const jwt = require('jsonwebtoken');
const TokenBlacklist = require('../models/TokenBlacklist');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: {
          code: 401,
          message: 'Authentication required',
        },
      });
    }

    const token = authHeader.substring(7);

    // Check if token is blacklisted
    const blacklisted = await TokenBlacklist.findOne({ token });
    if (blacklisted) {
      return res.status(401).json({
        error: {
          code: 401,
          message: 'Token invalid',
        },
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: {
          code: 401,
          message: 'Invalid token',
        },
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: {
          code: 401,
          message: 'Token expired',
        },
      });
    }
    return res.status(500).json({
      error: {
        code: 500,
        message: 'Authentication error',
      },
    });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({
      error: {
        code: 403,
        message: 'Forbidden: Admin access required',
      },
    });
  }
  next();
};

module.exports = { authenticate, requireAdmin };
