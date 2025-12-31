import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';
import { getPaginationParams, getPaginationResponse } from '../utils/pagination.js';
import { validationResult } from 'express-validator';

export const getAssistants = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { search } = req.query;

    const query = { role: 'assistant' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const [assistants, total] = await Promise.all([
      User.find(query).select('-password').skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(query),
    ]);

    sendSuccess(res, {
      assistants,
      pagination: getPaginationResponse(page, limit, total),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch assistants', 'FETCH_ERROR', 500);
  }
};

export const getAssistantById = async (req, res) => {
  try {
    const assistant = await User.findById(req.params.id).select('-password');

    if (!assistant || assistant.role !== 'assistant') {
      return sendError(res, 'Assistant not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, assistant);
  } catch (error) {
    sendError(res, 'Failed to fetch assistant', 'FETCH_ERROR', 500);
  }
};

export const createAssistant = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors.mapped());
    }

    const { name, email, password, avatar } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const assistant = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'assistant',
      avatar,
    });

    await assistant.save();

    const assistantData = assistant.toObject();
    delete assistantData.password;

    sendSuccess(res, { assistant: assistantData }, 201);
  } catch (error) {
    if (error.code === 11000) {
      return sendError(res, 'Email already exists', 'DUPLICATE_EMAIL', 409);
    }
    sendError(res, 'Failed to create assistant', 'CREATE_ERROR', 500);
  }
};

export const updateAssistant = async (req, res) => {
  try {
    const { name, email, password, avatar } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email.toLowerCase();
    if (avatar !== undefined) updateData.avatar = avatar;
    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const assistant = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select('-password');

    if (!assistant || assistant.role !== 'assistant') {
      return sendError(res, 'Assistant not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, { assistant });
  } catch (error) {
    sendError(res, 'Failed to update assistant', 'UPDATE_ERROR', 500);
  }
};

export const deleteAssistant = async (req, res) => {
  try {
    const assistant = await User.findByIdAndDelete(req.params.id);

    if (!assistant || assistant.role !== 'assistant') {
      return sendError(res, 'Assistant not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, { message: 'Assistant deleted successfully' });
  } catch (error) {
    sendError(res, 'Failed to delete assistant', 'DELETE_ERROR', 500);
  }
};

