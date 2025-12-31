import express from 'express';
import { body } from 'express-validator';
import * as userController from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get(
  '/assistants',
  authenticate,
  authorize('admin', 'manager'),
  userController.getAssistants
);
router.get(
  '/assistants/:id',
  authenticate,
  authorize('admin', 'manager'),
  userController.getAssistantById
);
router.post(
  '/assistants',
  authenticate,
  authorize('admin', 'manager'),
  [
    body('name').notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 }),
  ],
  userController.createAssistant
);
router.patch(
  '/assistants/:id',
  authenticate,
  authorize('admin', 'manager'),
  userController.updateAssistant
);
router.delete(
  '/assistants/:id',
  authenticate,
  authorize('admin', 'manager'),
  userController.deleteAssistant
);

export default router;

