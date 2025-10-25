/**
 * Input Sanitization Middleware
 * 
 * This middleware sanitizes user input to prevent XSS attacks,
 * SQL injection, and other security vulnerabilities.
 */

import { Request, Response, NextFunction } from 'express';
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

// Create a JSDOM window for DOMPurify
const window = new JSDOM('').window;
const purify = DOMPurify(window);

/**
 * Sanitize a string value
 */
function sanitizeString(value: string): string {
  if (typeof value !== 'string') {
    return value;
  }
  
  // Remove potential SQL injection patterns
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
    /(\b(OR|AND)\s+\d+\s*=\s*\d+)/gi,
    /(\b(OR|AND)\s+'.*'\s*=\s*'.*')/gi,
    /(\b(OR|AND)\s+".*"\s*=\s*".*")/gi,
    /(\b(OR|AND)\s+\w+\s*=\s*\w+)/gi
  ];
  
  let sanitized = value;
  
  // Remove SQL injection patterns
  sqlPatterns.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '');
  });
  
  // Remove potential XSS patterns
  sanitized = sanitized
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
    .replace(/<link\b[^<]*(?:(?!<\/link>)<[^<]*)*<\/link>/gi, '')
    .replace(/<meta\b[^<]*(?:(?!<\/meta>)<[^<]*)*<\/meta>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/onload\s*=/gi, '')
    .replace(/onerror\s*=/gi, '')
    .replace(/onclick\s*=/gi, '')
    .replace(/onmouseover\s*=/gi, '')
    .replace(/onfocus\s*=/gi, '')
    .replace(/onblur\s*=/gi, '');
  
  // Use DOMPurify for additional sanitization
  sanitized = purify.sanitize(sanitized, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true
  });
  
  return sanitized;
}

/**
 * Sanitize an object recursively
 */
function sanitizeObject(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  
  if (typeof obj === 'object') {
    const sanitized: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
    }
    return sanitized;
  }
  
  return obj;
}

/**
 * Input sanitization middleware
 */
export const sanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // Sanitize request body
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObject(req.body);
    }
    
    // Sanitize query parameters
    if (req.query && typeof req.query === 'object') {
      req.query = sanitizeObject(req.query);
    }
    
    // Sanitize route parameters
    if (req.params && typeof req.params === 'object') {
      req.params = sanitizeObject(req.params);
    }
    
    next();
  } catch (error) {
    console.error('Input sanitization error:', error);
    
    res.status(400).json({
      success: false,
      error: {
        code: 'SANITIZATION_ERROR',
        message: 'Invalid input data'
      },
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * Strict sanitization for sensitive endpoints
 */
export const strictSanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // More aggressive sanitization for sensitive data
    if (req.body && typeof req.body === 'object') {
      // Remove any HTML tags completely
      const sanitizeStrict = (obj: any): any => {
        if (typeof obj === 'string') {
          return obj
            .replace(/<[^>]*>/g, '') // Remove all HTML tags
            .replace(/[<>]/g, '') // Remove remaining angle brackets
            .replace(/javascript:/gi, '')
            .replace(/vbscript:/gi, '')
            .replace(/data:/gi, '')
            .replace(/on\w+\s*=/gi, '') // Remove all event handlers
            .trim();
        }
        
        if (Array.isArray(obj)) {
          return obj.map(sanitizeStrict);
        }
        
        if (typeof obj === 'object' && obj !== null) {
          const sanitized: any = {};
          for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
              sanitized[key] = sanitizeStrict(obj[key]);
            }
          }
          return sanitized;
        }
        
        return obj;
      };
      
      req.body = sanitizeStrict(req.body);
    }
    
    next();
  } catch (error) {
    console.error('Strict input sanitization error:', error);
    
    res.status(400).json({
      success: false,
      error: {
        code: 'STRICT_SANITIZATION_ERROR',
        message: 'Invalid input data - contains potentially dangerous content'
      },
      timestamp: new Date().toISOString()
    });
  }
};

/**
 * SQL injection prevention middleware
 */
export const preventSQLInjection = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
      /(\b(OR|AND)\s+\d+\s*=\s*\d+)/gi,
      /(\b(OR|AND)\s+'.*'\s*=\s*'.*')/gi,
      /(\b(OR|AND)\s+".*"\s*=\s*".*")/gi,
      /(\b(OR|AND)\s+\w+\s*=\s*\w+)/gi,
      /(\b(OR|AND)\s+\d+\s*=\s*\d+)/gi,
      /(\b(OR|AND)\s+'.*'\s*=\s*'.*')/gi,
      /(\b(OR|AND)\s+".*"\s*=\s*".*")/gi,
      /(\b(OR|AND)\s+\w+\s*=\s*\w+)/gi,
      /(\b(OR|AND)\s+\d+\s*=\s*\d+)/gi,
      /(\b(OR|AND)\s+'.*'\s*=\s*'.*')/gi,
      /(\b(OR|AND)\s+".*"\s*=\s*'.*')/gi,
      /(\b(OR|AND)\s+\w+\s*=\s*\w+)/gi
    ];
    
    const checkForSQLInjection = (obj: any): boolean => {
      if (typeof obj === 'string') {
        return sqlPatterns.some(pattern => pattern.test(obj));
      }
      
      if (Array.isArray(obj)) {
        return obj.some(checkForSQLInjection);
      }
      
      if (typeof obj === 'object' && obj !== null) {
        return Object.values(obj).some(checkForSQLInjection);
      }
      
      return false;
    };
    
    // Check request body, query, and params for SQL injection
    const hasSQLInjection = 
      checkForSQLInjection(req.body) ||
      checkForSQLInjection(req.query) ||
      checkForSQLInjection(req.params);
    
    if (hasSQLInjection) {
      res.status(400).json({
        success: false,
        error: {
          code: 'SQL_INJECTION_DETECTED',
          message: 'Request contains potentially malicious SQL patterns'
        },
        timestamp: new Date().toISOString()
      });
      return;
    }
    
    next();
  } catch (error) {
    console.error('SQL injection prevention error:', error);
    
    res.status(400).json({
      success: false,
      error: {
        code: 'SECURITY_CHECK_ERROR',
        message: 'Security validation failed'
      },
      timestamp: new Date().toISOString()
    });
  }
};
