import express from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/stats', authenticate, dashboardController.getDashboardStats);
router.get('/insights', authenticate, dashboardController.getDashboardInsights);
router.get('/activities', authenticate, dashboardController.getDashboardActivities);
router.get('/alerts', authenticate, dashboardController.getDashboardAlerts);

export default router;

