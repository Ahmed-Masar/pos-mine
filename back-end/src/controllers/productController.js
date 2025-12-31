import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';
import { getPaginationParams, getPaginationResponse } from '../utils/pagination.js';
import { validationResult } from 'express-validator';

export const getProducts = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { search, categoryId, warehouseId, status } = req.query;

    const query = {};

    if (search) {
      // Search in product fields and category names
      const matchingCategories = await Category.find({
        name: { $regex: search, $options: 'i' },
      });
      const categoryIds = matchingCategories.map((c) => c._id);

      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { barcode: { $regex: search, $options: 'i' } },
        ...(categoryIds.length > 0 ? [{ categoryId: { $in: categoryIds } }] : []),
      ];
    }

    if (categoryId) {
      query.categoryId = categoryId;
    }

    if (warehouseId) {
      query.warehouseId = warehouseId;
    }

    if (status) {
      query.status = status;
    }

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('categoryId', 'id _id name description status')
        .populate('warehouseId', 'id _id name')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Product.countDocuments(query),
    ]);

    sendSuccess(res, {
      products,
      pagination: getPaginationResponse(page, limit, total),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch products', 'FETCH_ERROR', 500);
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('categoryId', 'id _id name description status')
      .populate('warehouseId', 'id _id name nameAr');

    if (!product) {
      return sendError(res, 'Product not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, product);
  } catch (error) {
    sendError(res, 'Failed to fetch product', 'FETCH_ERROR', 500);
  }
};

export const createProduct = async (req, res) => {
  try {
    // Handle legacy fields: if nameAr or nameEn are sent, combine them into name
    const productData = { ...req.body };
    if (productData.nameAr || productData.nameEn) {
      // Combine nameAr and nameEn into name if they exist
      const nameParts = [];
      if (productData.nameAr) nameParts.push(productData.nameAr);
      if (productData.nameEn) nameParts.push(productData.nameEn);
      productData.name = productData.name || nameParts.join(' / ');
      // Remove legacy fields
      delete productData.nameAr;
      delete productData.nameEn;
    }

    // Ensure name field exists
    if (!productData.name || productData.name.trim() === '') {
      return sendError(res, 'Product name is required (either "name" or "nameAr"/"nameEn" must be provided)', 'VALIDATION_ERROR', 400);
    }

    // Validate categoryId
    if (!productData.categoryId) {
      return sendError(
        res,
        'Category ID is required',
        'VALIDATION_ERROR',
        400,
        { categoryId: 'categoryId is required' }
      );
    }

    // Check if category exists
    const category = await Category.findById(productData.categoryId);
    if (!category) {
      return sendError(
        res,
        `Category with ID '${productData.categoryId}' not found`,
        'CATEGORY_NOT_FOUND',
        404
      );
    }

    // Update req.body for validation
    req.body.name = productData.name;

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors.mapped());
    }

    const product = new Product(productData);
    await product.save();

    const populatedProduct = await Product.findById(product._id)
      .populate('categoryId', 'id _id name description status')
      .populate('warehouseId', 'id _id name nameAr');

    sendSuccess(res, populatedProduct, 201);
  } catch (error) {
    console.error('Error creating product:', error);
    if (error.code === 11000) {
      return sendError(res, 'Product code already exists', 'DUPLICATE_CODE', 409);
    }
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message).join(', ');
      return sendError(res, `Validation error: ${validationErrors}`, 'VALIDATION_ERROR', 400);
    }
    if (error.name === 'CastError' && error.path === 'categoryId') {
      return sendError(
        res,
        'Invalid categoryId format',
        'VALIDATION_ERROR',
        400,
        { categoryId: 'categoryId must be a valid ObjectId' }
      );
    }
    sendError(res, `Failed to create product: ${error.message}`, 'CREATE_ERROR', 500);
  }
};

export const updateProduct = async (req, res) => {
  try {
    // If categoryId is being updated, validate it exists
    if (req.body.categoryId) {
      const category = await Category.findById(req.body.categoryId);
      if (!category) {
        return sendError(
          res,
          `Category with ID '${req.body.categoryId}' not found`,
          'CATEGORY_NOT_FOUND',
          404
        );
      }
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    )
      .populate('categoryId', 'id _id name description status')
      .populate('warehouseId', 'id _id name nameAr');

    if (!product) {
      return sendError(res, 'Product not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, product);
  } catch (error) {
    if (error.name === 'CastError' && error.path === 'categoryId') {
      return sendError(
        res,
        'Invalid categoryId format',
        'VALIDATION_ERROR',
        400,
        { categoryId: 'categoryId must be a valid ObjectId' }
      );
    }
    sendError(res, 'Failed to update product', 'UPDATE_ERROR', 500);
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return sendError(res, 'Product not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to delete product', 'DELETE_ERROR', 500);
  }
};

