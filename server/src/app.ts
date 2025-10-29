/**
 * HR Management System Server Application
 * 
 * Main Express.js application entry point with middleware configuration,
 * route registration, and error handling.
 */

/// <reference path="./types/express.d.ts" />
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/environment';

// Import routes
import authRoutes from './routes/auth.routes';
import departmentRoutes from './routes/department.routes';
import employeeRoutes from './routes/employee.routes';
import departmentHeadRoutes from './routes/department-head.routes';
import departmentDashboardRoutes from './routes/department-dashboard.routes';
import idCardRoutes from './routes/id-card.routes';
import attendanceRoutes from './routes/attendance.routes';
import overtimeRoutes from './routes/overtime.routes';
import timeCorrectionRoutes from './routes/time-correction.routes';
import leaveTypeRoutes from './routes/leave-type.routes';
import leaveRequestRoutes from './routes/leave-request.routes';
import employeeLeaveBalanceRoutes from './routes/employee-leave-balance.routes';
import benefitCategoryRoutes from './routes/benefit-category.routes';
import benefitTypeRoutes from './routes/benefit-type.routes';
import employeeBenefitRoutes from './routes/employee-benefit.routes';
import deductionCategoryRoutes from './routes/deduction-category.routes';
import deductionTypeRoutes from './routes/deduction-type.routes';
import employeeDeductionRoutes from './routes/employee-deduction.routes';
import payrollPeriodRoutes from './routes/payroll-period.routes';
import payrollRecordRoutes from './routes/payroll-record.routes';
import payrollGenerationRoutes from './routes/payroll-generation.routes';
import reportsRoutes from './routes/reports.routes';
import notificationRoutes from './routes/notification.routes';
import kioskRoutes from './routes/kiosk.routes';

// Import middleware
import { jwtAuthMiddleware } from './middleware/auth/jwt-auth.middleware';
import { errorHandler, notFoundHandler, handleUnhandledRejection, handleUncaughtException } from './middleware/error/error-handler.middleware';
import { requestLogger, errorLogger, securityLogger, performanceLogger } from './middleware/error/logging.middleware';
import { apiDocumentation, apiDocumentationHandler } from './middleware/api-documentation.middleware';

// Import new security middleware
import { 
  generalRateLimit, 
  authRateLimit, 
  passwordResetRateLimit, 
  fileUploadRateLimit, 
  payrollRateLimit 
} from './middleware/security/rate-limiting.middleware';
import { 
  sanitizeInput, 
  strictSanitizeInput, 
  preventSQLInjection 
} from './middleware/security/input-sanitization.middleware';
import { 
  uploadMiddleware, 
  idCardUploadMiddleware, 
  payrollUploadMiddleware, 
  documentUploadMiddleware,
  handleUploadError,
  validateUploadedFiles,
  cleanupUploadedFiles,
  getFileInfo
} from './middleware/upload/file-upload.middleware';

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:", "http://192.168.1.45:3000"],
    },
  },
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration - read from environment variable
const corsOrigins = process.env.CORS_ORIGIN 
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : ['http://localhost:5173'];

console.log('🌐 CORS Origins:', corsOrigins);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (corsOrigins.includes(origin)) {
      return callback(null, true);
    } else {
      console.log('❌ CORS blocked origin:', origin);
      return callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Kiosk-Key'],
  optionsSuccessStatus: 200,
  preflightContinue: false
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static file serving for uploads with CORS headers
app.use('/uploads', (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && corsOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-Kiosk-Key');
  next();
}, express.static('uploads'));

// Logging middleware
if (config.server.nodeEnv === 'development') {
  app.use(morgan('combined'));
} else {
  app.use(morgan('combined'));
}

// Custom logging middleware
app.use(requestLogger);
app.use(securityLogger);
app.use(performanceLogger);

// Rate limiting middleware
app.use(generalRateLimit);

// Input sanitization middleware
app.use(sanitizeInput);
app.use(preventSQLInjection);

// Health check endpoints
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'healthy'
    },
    message: 'HR Management System API is healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: config.server.nodeEnv
  });
});


// API Documentation endpoints
app.use('/api-docs', apiDocumentation.serve, apiDocumentation.setup);
app.get('/api-docs.json', apiDocumentation.getSpec);

// API routes with specific rate limiting
app.use('/api/auth', authRateLimit, authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/department-heads', departmentHeadRoutes);
app.use('/api/department-head', departmentDashboardRoutes);
app.use('/api/id-cards', idCardRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/overtime', overtimeRoutes);
app.use('/api/time-corrections', timeCorrectionRoutes);
app.use('/api/leave-types', leaveTypeRoutes);
app.use('/api/leave-requests', leaveRequestRoutes);
app.use('/api/employee-leave-balances', employeeLeaveBalanceRoutes);
app.use('/api/benefit-categories', benefitCategoryRoutes);
app.use('/api/benefit-types', benefitTypeRoutes);
app.use('/api/employee-benefits', employeeBenefitRoutes);
app.use('/api/deduction-categories', deductionCategoryRoutes);
app.use('/api/deduction-types', deductionTypeRoutes);
app.use('/api/employee-deductions', employeeDeductionRoutes);
app.use('/api/payroll/periods', payrollPeriodRoutes);
app.use('/api/payroll/records', payrollRecordRoutes);
app.use('/api/payroll', payrollRateLimit, payrollGenerationRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/kiosks', kioskRoutes);

// File upload routes
app.post('/api/upload/general', 
  fileUploadRateLimit,
  uploadMiddleware.array('files', 5),
  handleUploadError,
  validateUploadedFiles,
  cleanupUploadedFiles,
  getFileInfo,
  (req: Request, res: Response) => {
    res.json({
      success: true,
      message: 'Files uploaded successfully',
      files: req.uploadedFiles,
      timestamp: new Date().toISOString()
    });
  }
);

app.post('/api/upload/id-cards',
  fileUploadRateLimit,
  idCardUploadMiddleware.single('idCard'),
  handleUploadError,
  validateUploadedFiles,
  cleanupUploadedFiles,
  getFileInfo,
  (req: Request, res: Response) => {
    res.json({
      success: true,
      message: 'ID card uploaded successfully',
      file: req.uploadedFiles?.[0],
      timestamp: new Date().toISOString()
    });
  }
);

app.post('/api/upload/payroll',
  payrollRateLimit,
  payrollUploadMiddleware.single('payroll'),
  handleUploadError,
  validateUploadedFiles,
  cleanupUploadedFiles,
  getFileInfo,
  (req: Request, res: Response) => {
    res.json({
      success: true,
      message: 'Payroll document uploaded successfully',
      file: req.uploadedFiles?.[0],
      timestamp: new Date().toISOString()
    });
  }
);

app.post('/api/upload/documents',
  fileUploadRateLimit,
  documentUploadMiddleware.array('documents', 3),
  handleUploadError,
  validateUploadedFiles,
  cleanupUploadedFiles,
  getFileInfo,
  (req: Request, res: Response) => {
    res.json({
      success: true,
      message: 'Documents uploaded successfully',
      files: req.uploadedFiles,
      timestamp: new Date().toISOString()
    });
  }
);

// Protected API routes (example)
app.use('/api/protected', jwtAuthMiddleware.authenticate as any, (req: any, res) => {
  res.json({
    success: true,
    message: 'This is a protected route',
    user: req.user,
    timestamp: new Date().toISOString()
  });
});

// Method not allowed handler - must be before 404 handler
app.use((req: Request, res: Response, next: NextFunction): void => {
  // Handle specific known routes that should return 405 for wrong methods
  if (req.url === '/api/auth/login' && req.method !== 'POST') {
    res.status(405).json({
      success: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: `${req.method} method not allowed for ${req.url}`
      },
      timestamp: new Date().toISOString()
    });
    return;
  }

  next();
});

// 404 handler
app.use('*', notFoundHandler);

// Error logging middleware
app.use(errorLogger);

// Global error handler
app.use(errorHandler);

// Graceful shutdown handling
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Handle unhandled promise rejections and uncaught exceptions
handleUnhandledRejection();
handleUncaughtException();

export default app;