import express from 'express';
import { body } from 'express-validator';
import * as invoiceController from '../controllers/invoiceController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', invoiceController.getInvoices);
router.get('/:id', invoiceController.getInvoiceById);
router.post(
  '/',
  authenticate,
  [
    body('items').isArray({ min: 1 }),
    body('items.*.productId').notEmpty(),
    body('items.*.quantityM2').isFloat({ min: 0 }),
    body('items.*.cartons').isInt({ min: 1 }),
    body('paymentAmount').isFloat({ min: 0 }),
  ],
  invoiceController.createInvoice
);
router.put('/:id', authenticate, invoiceController.updateInvoice);
router.delete('/:id', authenticate, invoiceController.deleteInvoice);

export default router;

