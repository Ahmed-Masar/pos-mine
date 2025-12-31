import express from 'express';
import * as warehouseController from '../controllers/warehouseController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/', warehouseController.getWarehouses);
router.get('/:id', warehouseController.getWarehouseById);
router.post('/', authenticate, warehouseController.createWarehouse);
router.put('/:id', authenticate, warehouseController.updateWarehouse);
router.delete('/:id', authenticate, warehouseController.deleteWarehouse);

export default router;

