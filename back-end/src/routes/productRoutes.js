import express from 'express';
import { body } from 'express-validator';
import * as productController from '../controllers/productController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);
router.post(
  '/',
  authenticate,
  [
    body('name').optional(),
    body('nameAr').optional(),
    body('nameEn').optional(),
    body('code').notEmpty().withMessage('Product code is required'),
    body('categoryId').notEmpty().withMessage('Category ID is required'),
    body('size').notEmpty().withMessage('Size is required'),
    body('pricePerM2').isFloat({ min: 0 }).withMessage('Price per M2 must be a positive number'),
    body('piecesPerCarton').isInt({ min: 1 }).withMessage('Pieces per carton must be at least 1'),
    body('m2PerCarton').isFloat({ min: 0 }).withMessage('M2 per carton must be a positive number'),
    body('warehouseId').notEmpty().withMessage('Warehouse ID is required'),
  ],
  productController.createProduct
);
router.put('/:id', authenticate, productController.updateProduct);
router.delete('/:id', authenticate, productController.deleteProduct);

export default router;

