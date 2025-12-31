import express from 'express';
import * as directSaleController from '../controllers/directSaleController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticate, directSaleController.getDirectSales);
router.post('/', authenticate, directSaleController.createDirectSale);

export default router;

