import express from 'express';
import * as uploadController from '../controllers/uploadController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.post(
  '/',
  authenticate,
  uploadController.upload.single('file'),
  uploadController.uploadFile
);

router.delete('/:fileKey', authenticate, uploadController.deleteFile);

export default router;

