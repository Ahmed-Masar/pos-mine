import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';
import { validationResult } from 'express-validator';

export const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors.mapped());
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return sendError(res, 'Invalid credentials', 'INVALID_CREDENTIALS', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return sendError(res, 'Invalid credentials', 'INVALID_CREDENTIALS', 401);
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    const refreshToken = jwt.sign(
      { id: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    const userData = {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    sendSuccess(res, {
      user: userData,
      token,
      refreshToken,
      expiresIn: parseInt(process.env.JWT_EXPIRES_IN) || 3600,
    });
  } catch (error) {
    sendError(res, 'Login failed', 'LOGIN_ERROR', 500);
  }
};

export const logout = async (req, res) => {
  sendSuccess(res, null);
};

export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return sendError(res, 'User not found', 'NOT_FOUND', 404);
    }

    const userData = {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    sendSuccess(res, userData);
  } catch (error) {
    sendError(res, 'Failed to get user', 'GET_USER_ERROR', 500);
  }
};

export const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return sendError(res, 'Refresh token required', 'VALIDATION_ERROR', 400);
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      return sendError(res, 'User not found', 'NOT_FOUND', 404);
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    sendSuccess(res, {
      token,
      refreshToken,
    });
  } catch (error) {
    sendError(res, 'Invalid refresh token', 'INVALID_TOKEN', 401);
  }
};

export const changePassword = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors.mapped());
    }

    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);

    if (!user) {
      return sendError(res, 'User not found', 'NOT_FOUND', 404);
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      return sendError(res, 'Current password is incorrect', 'INVALID_PASSWORD', 400);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    sendSuccess(res, { message: 'Password updated successfully' });
  } catch (error) {
    sendError(res, 'Failed to change password', 'CHANGE_PASSWORD_ERROR', 500);
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    // TODO: Implement email sending logic
    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to process request', 'FORGOT_PASSWORD_ERROR', 500);
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    // TODO: Implement password reset logic
    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to reset password', 'RESET_PASSWORD_ERROR', 500);
  }
};

