/**
 * Logging Middleware
 * 
 * This middleware provides comprehensive request logging for the HR Management System.
 */

import { Request, Response, NextFunction } from 'express';
import { config } from '../../config/environment';

/**
 * Request logging interface
 */
interface LogEntry {
  timestamp: string;
  method: string;
  url: string;
  statusCode: number;
  responseTime: number;
  ip: string;
  userAgent: string;
  userId?: string;
  requestId?: string;
  body?: any;
  query?: any;
  params?: any;
}

/**
 * Generate request ID
 */
const generateRequestId = (): string => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

/**
 * Sanitize sensitive data from request body
 */
const sanitizeBody = (body: any): any => {
  if (!body || typeof body !== 'object') return body;
  
  const sensitiveFields = ['password', 'token', 'secret', 'key', 'authorization'];
  const sanitized = { ...body };
  
  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });
  
  return sanitized;
};

/**
 * Request logging middleware
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = Date.now();
  const requestId = generateRequestId();
  
  // Add request ID to request object
  (req as any).requestId = requestId;
  
  // Log request start
  if (config.server.nodeEnv === 'development') {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} - Request ID: ${requestId}`);
  }
  
  // Override res.end to log response
  const originalEnd = res.end.bind(res);
  res.end = function(chunk?: any, encoding?: any): any {
    const responseTime = Date.now() - startTime;
    
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      responseTime,
      ip: req.ip || req.connection.remoteAddress || 'unknown',
      userAgent: req.get('User-Agent') || 'unknown',
      userId: (req as any).user?.id,
      requestId,
      body: config.server.nodeEnv === 'development' ? sanitizeBody(req.body) : undefined,
      query: config.server.nodeEnv === 'development' ? req.query : undefined,
      params: config.server.nodeEnv === 'development' ? req.params : undefined
    };
    
    // Log based on environment
    if (config.server.nodeEnv === 'development') {
      console.log(JSON.stringify(logEntry, null, 2));
    } else {
      // In production, you might want to send to a logging service
      console.log(JSON.stringify(logEntry));
    }
    
    // Call original end method
    return originalEnd(chunk, encoding);
  };
  
  next();
};

/**
 * Error logging middleware
 */
export const errorLogger = (error: Error, req: Request, res: Response, next: NextFunction): void => {
  const logEntry = {
    timestamp: new Date().toISOString(),
    level: 'error',
    method: req.method,
    url: req.url,
    ip: req.ip || req.connection.remoteAddress || 'unknown',
    userAgent: req.get('User-Agent') || 'unknown',
    userId: (req as any).user?.id,
    requestId: (req as any).requestId,
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack
    }
  };
  
  console.error('Error Log:', JSON.stringify(logEntry, null, 2));
  next(error);
};

/**
 * Security logging middleware
 */
export const securityLogger = (req: Request, res: Response, next: NextFunction): void => {
  // Log suspicious activities
  const suspiciousPatterns = [
    /\.\./,  // Directory traversal
    /<script/i,  // XSS attempts
    /union.*select/i,  // SQL injection
    /drop.*table/i,  // SQL injection
    /delete.*from/i  // SQL injection
  ];
  
  const url = req.url.toLowerCase();
  const body = JSON.stringify(req.body || {}).toLowerCase();
  
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(url) || pattern.test(body)) {
      const securityLog = {
        timestamp: new Date().toISOString(),
        level: 'security',
        type: 'suspicious_activity',
        method: req.method,
        url: req.url,
        ip: req.ip || req.connection.remoteAddress || 'unknown',
        userAgent: req.get('User-Agent') || 'unknown',
        userId: (req as any).user?.id,
        requestId: (req as any).requestId,
        body: sanitizeBody(req.body)
      };
      
      console.warn('Security Alert:', JSON.stringify(securityLog, null, 2));
      break;
    }
  }
  
  next();
};

/**
 * Performance logging middleware
 */
export const performanceLogger = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = process.hrtime.bigint();
  
  res.on('finish', () => {
    const endTime = process.hrtime.bigint();
    const duration = Number(endTime - startTime) / 1000000; // Convert to milliseconds
    
    // Log slow requests (> 1 second)
    if (duration > 1000) {
      const performanceLog = {
        timestamp: new Date().toISOString(),
        level: 'performance',
        type: 'slow_request',
        method: req.method,
        url: req.url,
        duration: `${duration.toFixed(2)}ms`,
        statusCode: res.statusCode,
        ip: req.ip || req.connection.remoteAddress || 'unknown',
        userId: (req as any).user?.id,
        requestId: (req as any).requestId
      };
      
      console.warn('Performance Alert:', JSON.stringify(performanceLog, null, 2));
    }
  });
  
  next();
};
