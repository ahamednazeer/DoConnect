const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const TokenBlacklist = require('../models/TokenBlacklist');

// Register new user
exports.register = async (req, res, next) => {
  try {
    const { username, email, password, role } = req.body;

    // Validate password complexity
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,128}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Password must be 8-128 characters with uppercase, lowercase, digit, and special character'
        }
      });
    }

    // Check for duplicate (case-insensitive)
    const existingUser = await User.findOne({
      $or: [
        { email: email.toLowerCase() },
        { username: new RegExp(`^${username}$`, 'i') }
      ]
    });

    if (existingUser) {
      return res.status(409).json({
        error: {
          code: 409,
          message: 'Username or email already exists'
        }
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      username,
      email: email.toLowerCase(),
      passwordHash,
      role: role || 'User'
    });

    await user.save();

    res.status(201).json({
      success: true,
      data: {
        userId: user._id,
        username: user.username
      }
    });
  } catch (error) {
    next(error);
  }
};

// Login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user (case-insensitive)
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(401).json({
        error: {
          code: 401,
          message: 'Invalid email or password'
        }
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Account deactivated'
        }
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return res.status(401).json({
        error: {
          code: 401,
          message: 'Invalid email or password'
        }
      });
    }

    // Generate JWT
    const token = jwt.sign(
      {
        userId: user._id,
        username: user.username,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: `${process.env.JWT_EXPIRATION}s` }
    );

    res.status(200).json({
      success: true,
      data: {
        token,
        userId: user._id,
        username: user.username,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
};

// Logout
exports.logout = async (req, res, next) => {
  try {
    const token = req.token;

    // Add token to blacklist
    const decoded = jwt.decode(token);
    const expiresAt = new Date(decoded.exp * 1000);

    await TokenBlacklist.create({
      token,
      expiresAt
    });

    res.status(200).json({
      success: true,
      message: 'Logout successful'
    });
  } catch (error) {
    next(error);
  }
};

// Get current user
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash');

    if (!user) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'User not found'
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        userId: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        isActive: user.isActive,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};
