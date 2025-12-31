import express from 'express';
import * as transferController from '../controllers/branchTransferController.js';
import * as creditController from '../controllers/branchCreditController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Transfer routes
router.get('/transfers', authenticate, transferController.getBranchTransfers);
router.get('/transfers/:id', authenticate, transferController.getTransferById);
router.post('/transfers', authenticate, transferController.createTransfer);
router.patch('/transfers/:id/status', authenticate, transferController.updateTransferStatus);
router.delete('/transfers/:id', authenticate, transferController.deleteTransfer);

// Credit routes
router.get('/credits', authenticate, creditController.getBranchCredits);
router.get('/credits/:id', authenticate, creditController.getCreditById);
router.post('/credits', authenticate, creditController.createCredit);
router.patch('/credits/:id/pay', authenticate, creditController.markCreditAsPaid);
router.delete('/credits/:id', authenticate, creditController.deleteCredit);

export default router;

