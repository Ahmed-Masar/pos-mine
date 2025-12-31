import express from 'express';
import { body } from 'express-validator';
import * as customerController from '../controllers/customerController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', customerController.getCustomers);
router.get('/:id', customerController.getCustomerById);
router.post(
  '/',
  authenticate,
  [
    body('name').notEmpty(),
    body('phone').notEmpty(),
    body('email').optional().isEmail(),
  ],
  customerController.createCustomer
);
router.put('/:id', authenticate, customerController.updateCustomer);
router.delete('/:id', authenticate, customerController.deleteCustomer);

export default router;

