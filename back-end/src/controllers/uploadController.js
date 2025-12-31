import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { sendSuccess, sendError } from '../utils/response.js';

// Ensure upload directory exists
const uploadDir = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folder = req.body.folder || 'general';
    const folderPath = path.join(uploadDir, folder);
    
    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }
    
    cb(null, folderPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'application/pdf'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type'), false);
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB
  },
  fileFilter,
});

export const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return sendError(res, 'No file uploaded', 'NO_FILE', 400);
    }

    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3000/api';
    const folder = req.body.folder || 'general';
    const fileUrl = `${baseUrl}/upload/${folder}/${req.file.filename}`;

    sendSuccess(res, {
      url: fileUrl,
      key: `${folder}/${req.file.filename}`,
      size: req.file.size,
      mimeType: req.file.mimetype,
      uploadedAt: new Date(),
    });
  } catch (error) {
    sendError(res, 'Failed to upload file', 'UPLOAD_ERROR', 500);
  }
};

export const deleteFile = async (req, res) => {
  try {
    const { fileKey } = req.params;
    const filePath = path.join(uploadDir, fileKey);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      sendSuccess(res, null);
    } else {
      sendError(res, 'File not found', 'NOT_FOUND', 404);
    }
  } catch (error) {
    sendError(res, 'Failed to delete file', 'DELETE_ERROR', 500);
  }
};

