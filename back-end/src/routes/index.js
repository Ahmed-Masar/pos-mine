import express from 'express';
import authRoutes from './authRoutes.js';
import productRoutes from './productRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import customerRoutes from './customerRoutes.js';
import invoiceRoutes from './invoiceRoutes.js';
import warehouseRoutes from './warehouseRoutes.js';
import returnRoutes from './returnRoutes.js';
import financeRoutes from './financeRoutes.js';
import branchRoutes from './branchRoutes.js';
import directSaleRoutes from './directSaleRoutes.js';
import reportRoutes from './reportRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import userRoutes from './userRoutes.js';
import uploadRoutes from './uploadRoutes.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/customers', customerRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/warehouses', warehouseRoutes);
router.use('/returns', returnRoutes);
router.use('/finances', financeRoutes);
router.use('/branches', branchRoutes);
router.use('/direct-sales', directSaleRoutes);
router.use('/reports', reportRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/users', userRoutes);
router.use('/upload', uploadRoutes);

export default router;

