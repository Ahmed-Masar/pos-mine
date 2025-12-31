import express from 'express';
import * as transactionController from '../controllers/transactionController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/overview', authenticate, transactionController.getFinanceOverview);
router.get('/transactions', authenticate, transactionController.getTransactions);
router.post('/transactions', authenticate, transactionController.createTransaction);
router.put('/transactions/:id', authenticate, transactionController.updateTransaction);
router.delete('/transactions/:id', authenticate, transactionController.deleteTransaction);

export default router;

