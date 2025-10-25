/**
 * Custom Error Classes
 * 
 * This module defines custom error classes for the HR Management System.
 */

export class CustomError extends Error {
  public status: number;
  public code: string;
  public errors?: string[];

  constructor(message: string, status: number = 500, code: string = 'INTERNAL_SERVER_ERROR', errors?: string[]) {
    super(message);
    this.name = 'CustomError';
    this.status = status;
    this.code = code;
    this.errors = errors;
    
    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, CustomError);
    }
  }
}

export class ValidationError extends CustomError {
  constructor(message: string, errors?: string[]) {
    super(message, 400, 'VALIDATION_ERROR', errors);
    this.name = 'ValidationError';
  }
}

export class AuthenticationError extends CustomError {
  constructor(message: string = 'Authentication failed') {
    super(message, 401, 'UNAUTHORIZED');
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends CustomError {
  constructor(message: string = 'Access denied') {
    super(message, 403, 'FORBIDDEN');
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends CustomError {
  constructor(message: string = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class MethodNotAllowedError extends CustomError {
  constructor(message: string = 'Method not allowed') {
    super(message, 405, 'METHOD_NOT_ALLOWED');
    this.name = 'MethodNotAllowedError';
  }
}

export class ConflictError extends CustomError {
  constructor(message: string = 'Resource conflict') {
    super(message, 409, 'CONFLICT');
    this.name = 'ConflictError';
  }
}

export class InternalServerError extends CustomError {
  constructor(message: string = 'Internal server error') {
    super(message, 500, 'INTERNAL_SERVER_ERROR');
    this.name = 'InternalServerError';
  }
}
