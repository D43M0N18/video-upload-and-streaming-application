/**
 * Authentication Controller
 * Handles user registration, login, and token management
 */

import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { generateAccessToken, generateRefreshToken, verifyToken } from '../config/jwt.js';
import logger from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * Register new user
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const { email, password, firstName, lastName, tenantId } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({
      success: false,
      message: 'User with this email already exists'
    });
  }

  // Create new user
  const user = await User.create({
    email,
    password,
    firstName,
    lastName,
    role: 'viewer', // Default role
    tenantId: tenantId || 'default'
  });

  // Generate tokens
  const accessToken = generateAccessToken({
    userId: user._id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId
  });

  const refreshToken = generateRefreshToken({
    userId: user._id
  });

  // Save refresh token to user
  user.refreshToken = refreshToken;
  await user.save();

  // Log registration event
  await AuditLog.logAction({
    userId: user._id,
    action: 'register',
    status: 'success',
    details: { email: user.email, role: user.role },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  logger.info(`New user registered: ${user.email}`);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        role: user.role,
        tenantId: user.tenantId
      },
      accessToken,
      refreshToken
    }
  });
});

/**
 * Login user
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user and include password field
  const user = await User.findOne({ email }).select('+password');
  
  if (!user) {
    // Log failed login attempt
    await AuditLog.logAction({
      action: 'login',
      status: 'failure',
      details: { email, reason: 'User not found' },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
    
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials'
    });
  }

  // Check if user is active
  if (!user.isActive) {
    // Log failed login attempt for inactive account
    await AuditLog.logAction({
      userId: user._id,
      action: 'login',
      status: 'failure',
      details: { email, reason: 'Account deactivated' },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
    
    return res.status(403).json({
      success: false,
      message: 'Account is deactivated'
    });
  }

  // Verify password
  const isPasswordValid = await user.comparePassword(password);
  
  if (!isPasswordValid) {
    // Log failed login attempt for invalid password
    await AuditLog.logAction({
      userId: user._id,
      action: 'login',
      status: 'failure',
      details: { email, reason: 'Invalid password' },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });
    
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials'
    });
  }

  // Generate tokens
  const accessToken = generateAccessToken({
    userId: user._id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId
  });

  const refreshToken = generateRefreshToken({
    userId: user._id
  });

  // Update refresh token and last login
  user.refreshToken = refreshToken;
  await user.updateLastLogin();

  // Log successful login event
  await AuditLog.logAction({
    userId: user._id,
    action: 'login',
    status: 'success',
    details: { email: user.email },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  logger.info(`User logged in: ${user.email}`);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        role: user.role,
        tenantId: user.tenantId,
        lastLogin: user.lastLogin
      },
      accessToken,
      refreshToken
    }
  });
});

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
export const refreshAccessToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({
      success: false,
      message: 'Refresh token required'
    });
  }

  // Verify refresh token
  const decoded = verifyToken(refreshToken);

  if (decoded.type !== 'refresh') {
    return res.status(400).json({
      success: false,
      message: 'Invalid token type'
    });
  }

  // Find user
  const user = await User.findById(decoded.userId).select('+refreshToken');
  
  if (!user || user.refreshToken !== refreshToken) {
    return res.status(401).json({
      success: false,
      message: 'Invalid refresh token'
    });
  }

  // Generate new access token
  const newAccessToken = generateAccessToken({
    userId: user._id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId
  });

  res.status(200).json({
    success: true,
    message: 'Token refreshed successfully',
    data: {
      accessToken: newAccessToken
    }
  });
});

/**
 * Logout user
 * POST /api/auth/logout
 */
export const logout = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  // Clear refresh token
  await User.findByIdAndUpdate(userId, { refreshToken: null });

  // Log successful logout event
  await AuditLog.logAction({
    userId,
    action: 'logout',
    status: 'success',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  logger.info(`User logged out: ${userId}`);

  res.status(200).json({
    success: true,
    message: 'Logout successful'
  });
});

/**
 * Get user profile
 * GET /api/auth/profile
 */
export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        role: user.role,
        tenantId: user.tenantId,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt
      }
    }
  });
});

/**
 * Update user profile
 * PUT /api/auth/profile
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName } = req.body;

  const user = await User.findById(req.user.userId);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Update allowed fields
  if (firstName) user.firstName = firstName;
  if (lastName) user.lastName = lastName;

  await user.save();

  logger.info(`Profile updated for user: ${user.email}`);

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        role: user.role
      }
    }
  });
});

export default {
  register,
  login,
  refreshAccessToken,
  logout,
  getProfile,
  updateProfile
};
