import express from 'express';
import * as reportController from '../controllers/reportController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/sales', authenticate, reportController.getSalesReport);
router.get('/inventory', authenticate, reportController.getInventoryReport);
router.get('/export/pdf', authenticate, reportController.exportReport);

export default router;

