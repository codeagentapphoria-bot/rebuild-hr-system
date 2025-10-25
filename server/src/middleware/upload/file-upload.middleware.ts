/**
 * File Upload Middleware
 * 
 * This middleware handles file uploads with validation, security checks,
 * and proper file management for the HR Management System.
 */

import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request, Response, NextFunction } from 'express';
import { config } from '../../config/environment';

/**
 * Create upload directory if it doesn't exist
 */
const ensureUploadDir = (dir: string): void => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

/**
 * File filter function to validate file types
 */
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback): void => {
  // Check if file type is allowed
  if (config.upload.allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed. Allowed types: ${config.upload.allowedTypes.join(', ')}`));
  }
};

/**
 * Storage configuration for different upload types
 */
const createStorage = (destination: string) => {
  ensureUploadDir(destination);
  
  return multer.diskStorage({
    destination: (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
      cb(null, destination);
    },
    filename: (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
      // Generate unique filename with timestamp and random string
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 15);
      const extension = path.extname(file.originalname);
      const filename = `${timestamp}_${randomString}${extension}`;
      cb(null, filename);
    }
  });
};

/**
 * General file upload middleware
 */
export const uploadMiddleware = multer({
  storage: createStorage(config.upload.path),
  fileFilter,
  limits: {
    fileSize: config.upload.maxSize,
    files: 5 // Maximum 5 files per request
  }
});

/**
 * ID card upload middleware
 */
export const idCardUploadMiddleware = multer({
  storage: createStorage(config.upload.idCard.outputPath),
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB for ID cards
    files: 1 // Only one file per request
  }
});

/**
 * Payroll PDF upload middleware
 */
export const payrollUploadMiddleware = multer({
  storage: createStorage(config.payroll.pdf.outputPath),
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    // Only allow PDF files for payroll
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed for payroll uploads'));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB for PDFs
    files: 1 // Only one file per request
  }
});

/**
 * Document upload middleware for general documents
 */
export const documentUploadMiddleware = multer({
  storage: createStorage(path.join(config.upload.path, 'documents')),
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    // Allow common document types
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'image/jpeg',
      'image/png',
      'image/gif'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed for document uploads`));
    }
  },
  limits: {
    fileSize: config.upload.maxSize,
    files: 3 // Maximum 3 files per request
  }
});

/**
 * Error handler for file upload errors
 */
export const handleUploadError = (error: any, req: Request, res: Response, next: NextFunction): void => {
  if (error instanceof multer.MulterError) {
    let message = 'File upload error';
    
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        message = `File too large. Maximum size is ${config.upload.maxSize / (1024 * 1024)}MB`;
        break;
      case 'LIMIT_FILE_COUNT':
        message = 'Too many files. Maximum files allowed exceeded';
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = 'Unexpected file field';
        break;
      default:
        message = error.message;
    }
    
    res.status(400).json({
      success: false,
      error: {
        code: 'FILE_UPLOAD_ERROR',
        message
      },
      timestamp: new Date().toISOString()
    });
  } else if (error.message.includes('File type')) {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_FILE_TYPE',
        message: error.message
      },
      timestamp: new Date().toISOString()
    });
  } else {
    next(error);
  }
};

/**
 * Validate uploaded files
 */
export const validateUploadedFiles = (req: Request, res: Response, next: NextFunction): void => {
  try {
    if (!req.files || (Array.isArray(req.files) && req.files.length === 0)) {
      res.status(400).json({
        success: false,
        error: {
          code: 'NO_FILES_UPLOADED',
          message: 'No files were uploaded'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }

    const files = Array.isArray(req.files) ? req.files : Object.values(req.files).flat();
    
    // Validate each file
    for (const file of files) {
      // Check file size
      if (file.size > config.upload.maxSize) {
        res.status(400).json({
          success: false,
          error: {
            code: 'FILE_TOO_LARGE',
            message: `File ${file.originalname} is too large. Maximum size is ${config.upload.maxSize / (1024 * 1024)}MB`
          },
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Check file type
      if (!config.upload.allowedTypes.includes(file.mimetype)) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_FILE_TYPE',
            message: `File ${file.originalname} has invalid type. Allowed types: ${config.upload.allowedTypes.join(', ')}`
          },
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Check for potentially dangerous file extensions
      const dangerousExtensions = ['.exe', '.bat', '.cmd', '.com', '.pif', '.scr', '.vbs', '.js', '.jar'];
      const fileExtension = path.extname(file.originalname).toLowerCase();
      
      if (dangerousExtensions.includes(fileExtension)) {
        res.status(400).json({
          success: false,
          error: {
            code: 'DANGEROUS_FILE_TYPE',
            message: `File ${file.originalname} has a potentially dangerous extension`
          },
          timestamp: new Date().toISOString()
        });
        return;
      }
    }

    next();
  } catch (error) {
    console.error('File validation error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'FILE_VALIDATION_ERROR',
        message: 'Error validating uploaded files'
      },
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * Clean up uploaded files on error
 */
export const cleanupUploadedFiles = (req: Request, res: Response, next: NextFunction): void => {
  const originalSend = res.send;
  
  res.send = function(data: any) {
    // If response indicates an error, clean up uploaded files
    if (res.statusCode >= 400 && req.files) {
      const files = Array.isArray(req.files) ? req.files : Object.values(req.files).flat();
      
      files.forEach((file: Express.Multer.File) => {
        try {
          if (fs.existsSync(file.path)) {
            fs.unlinkSync(file.path);
            console.log(`Cleaned up file: ${file.path}`);
          }
        } catch (error) {
          console.error(`Error cleaning up file ${file.path}:`, error);
        }
      });
    }
    
    return originalSend.call(this, data);
  };
  
  next();
};

/**
 * Get file information
 */
export const getFileInfo = (req: Request, res: Response, next: NextFunction): void => {
  try {
    if (req.files) {
      const files = Array.isArray(req.files) ? req.files : Object.values(req.files).flat();
      
      const fileInfo = files.map((file: Express.Multer.File) => ({
        originalName: file.originalname,
        filename: file.filename,
        path: file.path,
        size: file.size,
        mimetype: file.mimetype,
        uploadedAt: new Date().toISOString()
      }));
      
      req.uploadedFiles = fileInfo;
    }
    
    next();
  } catch (error) {
    console.error('Error getting file info:', error);
    next(error);
  }
};
