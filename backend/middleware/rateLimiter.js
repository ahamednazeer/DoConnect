const rateLimit = require('express-rate-limit');

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: {
      code: 429,
      message: 'Too many requests, please try again later.'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Strict rate limiter for sensitive operations (votes, likes)
const strictLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // Limit each IP to 20 requests per minute
  message: {
    error: {
      code: 429,
      message: 'Too many requests, please slow down.'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Very strict limiter for votes - uses user ID only
const voteLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10, // Limit to 10 votes per minute per user
  message: {
    error: {
      code: 429,
      message: 'Too many vote attempts. Please wait before voting again.'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Use user ID for rate limiting (auth middleware will ensure user exists)
  keyGenerator: (req) => {
    return req.user && req.user.userId ? `user_${req.user.userId.toString()}` : 'anonymous';
  }
});

// Auth rate limiter (login/register)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 auth attempts per 15 minutes
  message: {
    error: {
      code: 429,
      message: 'Too many authentication attempts. Please try again in 15 minutes.'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Upload rate limiter
const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10, // Limit each IP to 10 uploads per 10 minutes
  message: {
    error: {
      code: 429,
      message: 'Too many uploads. Please wait before uploading again.'
    }
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  apiLimiter,
  strictLimiter,
  voteLimiter,
  authLimiter,
  uploadLimiter
};
