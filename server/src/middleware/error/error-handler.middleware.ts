/**
 * Error Handler Middleware
 * 
 * This middleware provides comprehensive error handling for the HR Management System.
 */

import { Request, Response, NextFunction } from 'express';
import { config } from '../../config/environment';

/**
 * Custom error classes
 */
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public code?: string;

  constructor(message: string, statusCode: number = 500, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.code = code;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 403, 'AUTHORIZATION_ERROR');
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND_ERROR');
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string = 'Resource conflict') {
    super(message, 409, 'CONFLICT_ERROR');
    this.name = 'ConflictError';
  }
}

export class DatabaseError extends AppError {
  constructor(message: string = 'Database operation failed') {
    super(message, 500, 'DATABASE_ERROR');
    this.name = 'DatabaseError';
  }
}

/**
 * Error logging utility
 */
export const logError = (error: Error, req: Request, additionalInfo?: any): void => {
  const errorInfo = {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: (req as any).user?.id,
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack
    },
    ...additionalInfo
  };

  console.error('Application Error:', JSON.stringify(errorInfo, null, 2));
};

/**
 * Send error response
 */
const sendErrorResponse = (res: Response, error: AppError, isDevelopment: boolean): void => {
  const response: any = {
    success: false,
    error: {
      code: error.code || 'INTERNAL_SERVER_ERROR',
      message: error.message
    },
    timestamp: new Date().toISOString()
  };

  if (isDevelopment) {
    response.error.stack = error.stack;
    response.error.details = error;
  }

  res.status(error.statusCode).json(response);
};

/**
 * Handle different types of errors
 */
const handleJWTError = (): AppError => {
  return new AuthenticationError('Invalid token. Please log in again.');
};

const handleJWTExpiredError = (): AppError => {
  return new AuthenticationError('Your token has expired. Please log in again.');
};

const handleValidationError = (error: any): AppError => {
  const message = Object.values(error.errors).map((val: any) => val.message).join('. ');
  return new ValidationError(message);
};

const handleDuplicateFieldsDB = (error: any): AppError => {
  const value = error.errmsg.match(/(["'])(\\?.)*?\1/)[0];
  const message = `Duplicate field value: ${value}. Please use another value.`;
  return new ConflictError(message);
};

const handleCastErrorDB = (error: any): AppError => {
  const message = `Invalid ${error.path}: ${error.value}`;
  return new ValidationError(message);
};

const handleDatabaseError = (error: any): AppError => {
  return new DatabaseError('Database operation failed');
};

/**
 * Global error handler middleware
 */
export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let err = { ...error };
  err.message = error.message;

  // Log the error
  logError(error, req);

  // Handle specific error types
  if (error.name === 'JsonWebTokenError') {
    err = handleJWTError();
  } else if (error.name === 'TokenExpiredError') {
    err = handleJWTExpiredError();
  } else if (error.name === 'ValidationError') {
    err = handleValidationError(error);
  } else if (error.name === 'CustomError') {
    // Handle CustomError from utils/errors.ts
    err.statusCode = error.status;
    err.code = error.code; // Preserve the error code
    err.isOperational = true;
  } else if (error.code === 11000) {
    err = handleDuplicateFieldsDB(error);
  } else if (error.name === 'CastError') {
    err = handleCastErrorDB(error);
  } else if (error.code && error.code.startsWith('23')) {
    err = handleDatabaseError(error);
  }

  // If it's not an operational error, make it one
  if (!err.isOperational) {
    err = new AppError('Something went wrong!', 500);
  }

  sendErrorResponse(res, err, config.server.nodeEnv === 'development');
};

/**
 * Async error handler wrapper
 */
export const catchAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * 404 handler for undefined routes
 */
export const notFoundHandler = (req: Request, res: Response, next: NextFunction): void => {
  const error = new NotFoundError(`Route ${req.originalUrl} not found`);
  next(error);
};

/**
 * Unhandled promise rejection handler
 */
export const handleUnhandledRejection = (): void => {
  process.on('unhandledRejection', (err: Error) => {
    console.error('Unhandled Promise Rejection:', err);
    process.exit(1);
  });
};

/**
 * Uncaught exception handler
 */
export const handleUncaughtException = (): void => {
  process.on('uncaughtException', (err: Error) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
  });
};
