import express from 'express';
import { body } from 'express-validator';
import * as categoryController from '../controllers/categoryController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Public read access
router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategoryById);

// Protected routes
router.post(
  '/',
  authenticate,
  [
    body('name')
      .notEmpty()
      .withMessage('Name is required')
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be between 1 and 100 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Description must not exceed 500 characters'),
    body('status')
      .optional()
      .isIn(['active', 'inactive'])
      .withMessage('Status must be either "active" or "inactive"'),
  ],
  categoryController.createCategory
);

router.put(
  '/:id',
  authenticate,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be between 1 and 100 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Description must not exceed 500 characters'),
    body('status')
      .optional()
      .isIn(['active', 'inactive'])
      .withMessage('Status must be either "active" or "inactive"'),
  ],
  categoryController.updateCategory
);

router.delete('/:id', authenticate, categoryController.deleteCategory);

export default router;

