import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendError } from '../utils/response.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'No token provided', 'UNAUTHORIZED', 401);
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return sendError(res, 'User not found', 'UNAUTHORIZED', 401);
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
    };
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return sendError(res, 'Invalid token', 'UNAUTHORIZED', 401);
    }
    if (error.name === 'TokenExpiredError') {
      return sendError(res, 'Token expired', 'TOKEN_EXPIRED', 401);
    }
    return sendError(res, 'Authentication failed', 'UNAUTHORIZED', 401);
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Authentication required', 'UNAUTHORIZED', 401);
    }
    
    if (!roles.includes(req.user.role)) {
      return sendError(res, 'Insufficient permissions', 'FORBIDDEN', 403);
    }
    
    next();
  };
};

