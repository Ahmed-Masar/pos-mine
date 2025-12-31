import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';
import { getPaginationParams, getPaginationResponse } from '../utils/pagination.js';
import { validationResult } from 'express-validator';

export const getCategories = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { search, status } = req.query;

    const query = {};

    // Search in name and description
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Filter by status
    if (status) {
      query.status = status;
    }

    const [categories, total] = await Promise.all([
      Category.find(query)
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Category.countDocuments(query),
    ]);

    sendSuccess(res, {
      categories,
      pagination: getPaginationResponse(page, limit, total),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch categories', 'FETCH_ERROR', 500);
  }
};

export const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return sendError(res, 'Category not found', 'CATEGORY_NOT_FOUND', 404);
    }

    sendSuccess(res, category);
  } catch (error) {
    if (error.name === 'CastError') {
      return sendError(res, 'Invalid category ID format', 'INVALID_ID', 400);
    }
    sendError(res, 'Failed to fetch category', 'FETCH_ERROR', 500);
  }
};

export const createCategory = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors.mapped());
    }

    const { name, description, status } = req.body;

    // Check for duplicate name (case-insensitive)
    const existingCategory = await Category.findOne({
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
    });

    if (existingCategory) {
      return sendError(
        res,
        `Category with name '${name}' already exists`,
        'DUPLICATE_CATEGORY',
        409
      );
    }

    const categoryData = {
      name: name.trim(),
      ...(description && { description: description.trim() }),
      ...(status && { status }),
    };

    const category = new Category(categoryData);
    await category.save();

    sendSuccess(res, category, 201);
  } catch (error) {
    console.error('Error creating category:', error);
    if (error.code === 11000) {
      return sendError(res, 'Category name already exists', 'DUPLICATE_CATEGORY', 409);
    }
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors)
        .map((err) => err.message)
        .join(', ');
      return sendError(
        res,
        `Validation error: ${validationErrors}`,
        'VALIDATION_ERROR',
        400
      );
    }
    sendError(res, `Failed to create category: ${error.message}`, 'CREATE_ERROR', 500);
  }
};

export const updateCategory = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors.mapped());
    }

    const category = await Category.findById(req.params.id);

    if (!category) {
      return sendError(res, 'Category not found', 'CATEGORY_NOT_FOUND', 404);
    }

    const { name, description, status } = req.body;
    const updateData = {};

    // Check for duplicate name if name is being updated (case-insensitive)
    if (name) {
      const trimmedName = name.trim();
      const existingCategory = await Category.findOne({
        name: { $regex: new RegExp(`^${trimmedName}$`, 'i') },
        _id: { $ne: req.params.id }, // Exclude current category
      });

      if (existingCategory) {
        return sendError(
          res,
          `Category with name '${trimmedName}' already exists`,
          'DUPLICATE_CATEGORY',
          409
        );
      }

      updateData.name = trimmedName;
    }

    if (description !== undefined) {
      updateData.description = description ? description.trim() : null;
    }

    if (status !== undefined) {
      updateData.status = status;
    }

    const updatedCategory = await Category.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    sendSuccess(res, updatedCategory);
  } catch (error) {
    console.error('Error updating category:', error);
    if (error.name === 'CastError') {
      return sendError(res, 'Invalid category ID format', 'INVALID_ID', 400);
    }
    if (error.code === 11000) {
      return sendError(res, 'Category name already exists', 'DUPLICATE_CATEGORY', 409);
    }
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors)
        .map((err) => err.message)
        .join(', ');
      return sendError(
        res,
        `Validation error: ${validationErrors}`,
        'VALIDATION_ERROR',
        400
      );
    }
    sendError(res, `Failed to update category: ${error.message}`, 'UPDATE_ERROR', 500);
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return sendError(res, 'Category not found', 'CATEGORY_NOT_FOUND', 404);
    }

    // Check if category is being used by any products
    const productsUsingCategory = await Product.countDocuments({
      categoryId: req.params.id,
    });

    if (productsUsingCategory > 0) {
      return sendError(
        res,
        'Cannot delete category because it is being used by products',
        'CATEGORY_IN_USE',
        409
      );
    }

    await Category.findByIdAndDelete(req.params.id);

    sendSuccess(res, null);
  } catch (error) {
    console.error('Error deleting category:', error);
    if (error.name === 'CastError') {
      return sendError(res, 'Invalid category ID format', 'INVALID_ID', 400);
    }
    sendError(res, `Failed to delete category: ${error.message}`, 'DELETE_ERROR', 500);
  }
};

