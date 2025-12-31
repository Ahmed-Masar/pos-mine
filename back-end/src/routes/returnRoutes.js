import express from 'express';
import { body } from 'express-validator';
import * as returnController from '../controllers/returnController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', returnController.getReturns);
router.get('/:id', returnController.getReturnById);
router.post(
  '/',
  authenticate,
  [
    body('originalInvoiceId').notEmpty(),
    body('items').isArray({ min: 1 }),
    body('items.*.productId').notEmpty(),
    body('items.*.reason').notEmpty(),
  ],
  returnController.createReturn
);
router.patch('/:id/status', authenticate, returnController.updateReturnStatus);
router.delete('/:id', authenticate, returnController.deleteReturn);

export default router;

