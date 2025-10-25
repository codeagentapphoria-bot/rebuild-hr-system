/**
 * Rate Limiting Middleware
 * 
 * This middleware implements rate limiting to prevent abuse and protect against
 * brute force attacks, DoS attacks, and API abuse.
 */

import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../../config/environment';

/**
 * General rate limiter for all API endpoints
 */
export const generalRateLimit = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  skipSuccessfulRequests: config.rateLimit.skipSuccessfulRequests,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP, please try again later'
    },
    timestamp: new Date().toISOString()
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests from this IP, please try again later'
      },
      timestamp: new Date().toISOString(),
      retryAfter: Math.round(config.rateLimit.windowMs / 1000)
    });
  }
});

/**
 * Strict rate limiter for authentication endpoints
 */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per 15 minutes
  skipSuccessfulRequests: true,
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts, please try again later'
    },
    timestamp: new Date().toISOString()
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'AUTH_RATE_LIMIT_EXCEEDED',
        message: 'Too many authentication attempts, please try again later'
      },
      timestamp: new Date().toISOString(),
      retryAfter: 900 // 15 minutes in seconds
    });
  }
});

/**
 * Password reset rate limiter
 */
export const passwordResetRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 password reset attempts per hour
  skipSuccessfulRequests: true,
  message: {
    success: false,
    error: {
      code: 'PASSWORD_RESET_RATE_LIMIT_EXCEEDED',
      message: 'Too many password reset attempts, please try again later'
    },
    timestamp: new Date().toISOString()
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'PASSWORD_RESET_RATE_LIMIT_EXCEEDED',
        message: 'Too many password reset attempts, please try again later'
      },
      timestamp: new Date().toISOString(),
      retryAfter: 3600 // 1 hour in seconds
    });
  }
});

/**
 * File upload rate limiter
 */
export const fileUploadRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 file uploads per hour
  skipSuccessfulRequests: false,
  message: {
    success: false,
    error: {
      code: 'FILE_UPLOAD_RATE_LIMIT_EXCEEDED',
      message: 'Too many file uploads, please try again later'
    },
    timestamp: new Date().toISOString()
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'FILE_UPLOAD_RATE_LIMIT_EXCEEDED',
        message: 'Too many file uploads, please try again later'
      },
      timestamp: new Date().toISOString(),
      retryAfter: 3600 // 1 hour in seconds
    });
  }
});

/**
 * Payroll generation rate limiter (HR only)
 */
export const payrollRateLimit = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, // 24 hours
  max: 3, // 3 payroll generations per day
  skipSuccessfulRequests: false,
  message: {
    success: false,
    error: {
      code: 'PAYROLL_RATE_LIMIT_EXCEEDED',
      message: 'Too many payroll generation attempts, please try again later'
    },
    timestamp: new Date().toISOString()
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: {
        code: 'PAYROLL_RATE_LIMIT_EXCEEDED',
        message: 'Too many payroll generation attempts, please try again later'
      },
      timestamp: new Date().toISOString(),
      retryAfter: 86400 // 24 hours in seconds
    });
  }
});

/**
 * Create custom rate limiter with specific configuration
 */
export const createCustomRateLimit = (options: {
  windowMs: number;
  max: number;
  skipSuccessfulRequests?: boolean;
  message?: string;
  code?: string;
}) => {
  return rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    skipSuccessfulRequests: options.skipSuccessfulRequests || false,
    message: {
      success: false,
      error: {
        code: options.code || 'RATE_LIMIT_EXCEEDED',
        message: options.message || 'Too many requests, please try again later'
      },
      timestamp: new Date().toISOString()
    },
    standardHeaders: true,
    legacyHeaders: false
  });
};
