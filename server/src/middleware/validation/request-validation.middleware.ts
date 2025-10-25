/**
 * Request Validation Middleware
 * 
 * This middleware handles comprehensive request validation for all API endpoints.
 */

import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

/**
 * Validation schemas for common request patterns
 */
export const validationSchemas = {
  // UUID validation
  uuid: Joi.string().uuid().required(),
  optionalUuid: Joi.string().uuid().optional(),
  
  // Pagination
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sort: Joi.string().valid('asc', 'desc').default('desc'),
    sortBy: Joi.string().optional()
  }),
  
  // Date range
  dateRange: Joi.object({
    start_date: Joi.date().required(),
    end_date: Joi.date().min(Joi.ref('start_date')).required()
  }),
  
  // User creation
  createUser: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    full_name: Joi.string().min(1).max(255).required(),
    position: Joi.string().max(255).optional(),
    gender: Joi.string().valid('male', 'female').optional(),
    role: Joi.string().valid('hr', 'department_head', 'employee').required(),
    department_id: Joi.string().uuid().optional(),
    employee_id: Joi.string().max(50).optional(),
    monthly_salary: Joi.number().min(0).optional(),
    is_active: Joi.boolean().optional(),
    email_verified: Joi.boolean().optional(),
    password_reset_token: Joi.string().optional(),
    password_reset_expires: Joi.date().optional(),
    setup_token: Joi.string().optional(),
    setup_token_expires: Joi.date().optional()
  }),
  
  // User update
  updateUser: Joi.object({
    email: Joi.string().email().optional(),
    full_name: Joi.string().min(1).max(255).optional(),
    position: Joi.string().max(255).optional(),
    gender: Joi.string().valid('male', 'female').optional(),
    role: Joi.string().valid('hr', 'department_head', 'employee').optional(),
    department_id: Joi.string().uuid().optional(),
    employee_id: Joi.string().max(50).optional(),
    monthly_salary: Joi.number().min(0).optional(),
    is_active: Joi.boolean().optional(),
    email_verified: Joi.boolean().optional(),
    password_reset_token: Joi.string().optional(),
    password_reset_expires: Joi.date().optional(),
    setup_token: Joi.string().optional(),
    setup_token_expires: Joi.date().optional()
  }),
  
  // Department creation
  createDepartment: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    description: Joi.string().max(500).optional()
  }),
  
  // Department update
  updateDepartment: Joi.object({
    name: Joi.string().min(1).max(100).optional(),
    description: Joi.string().max(500).optional()
  }),
  
  // Attendance recording
  clockIn: Joi.object({
    time: Joi.date().optional(),
    notes: Joi.string().max(500).optional()
  }),
  
  clockOut: Joi.object({
    time: Joi.date().optional(),
    notes: Joi.string().max(500).optional()
  }),
  
  // Leave request
  createLeaveRequest: Joi.object({
    leave_type_id: Joi.string().uuid().required(),
    start_date: Joi.date().required(),
    end_date: Joi.date().min(Joi.ref('start_date')).required(),
    reason: Joi.string().min(1).max(1000).required()
  }),
  
  // Leave request update
  updateLeaveRequest: Joi.object({
    status: Joi.string().valid('pending_department_head', 'approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr').optional(),
    department_head_comments: Joi.string().max(500).optional(),
    hr_comments: Joi.string().max(500).optional()
  }),
  
  // Overtime request
  createOvertimeRequest: Joi.object({
    date: Joi.date().required(),
    requested_hours: Joi.number().min(0.5).max(12).required(),
    start_time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
    end_time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
    reason: Joi.string().min(1).max(1000).required()
  }),
  
  // Time correction request
  createTimeCorrectionRequest: Joi.object({
    attendance_record_id: Joi.string().uuid().required(),
    correction_type: Joi.string().valid('morning_in', 'morning_out', 'afternoon_in', 'afternoon_out').required(),
    requested_time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
    reason: Joi.string().min(1).max(1000).required()
  }),
  
  // Benefit type creation
  createBenefitType: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    description: Joi.string().max(500).optional(),
    category_id: Joi.string().uuid().required(),
    value: Joi.number().min(0).required(),
    frequency: Joi.string().valid('monthly', 'yearly').required(),
    payment_month: Joi.number().integer().min(1).max(12).optional(),
    payment_day: Joi.number().integer().min(1).max(31).optional(),
    is_taxable: Joi.boolean().default(false)
  }),
  
  // Deduction type creation
  createDeductionType: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    description: Joi.string().max(500).optional(),
    category_id: Joi.string().uuid().required()
  })
};

/**
 * Generic validation middleware factory
 */
export const validateRequest = (schema: Joi.ObjectSchema, property: 'body' | 'query' | 'params' = 'body') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error, value } = schema.validate(req[property], { 
      abortEarly: false,
      stripUnknown: true 
    });
    
    if (error) {
      const errorDetails = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));
      
      res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errorDetails,
        timestamp: new Date().toISOString()
      });
      return;
    }
    
    // Replace the original property with validated and sanitized data
    req[property] = value;
    next();
  };
};

/**
 * Validate request body
 */
export const validateBody = (schema: Joi.ObjectSchema) => validateRequest(schema, 'body');

/**
 * Validate query parameters
 */
export const validateQuery = (schema: Joi.ObjectSchema) => validateRequest(schema, 'query');

/**
 * Validate route parameters
 */
export const validateParams = (schema: Joi.ObjectSchema) => validateRequest(schema, 'params');

/**
 * Validate UUID parameter
 */
export const validateUuidParam = (paramName: string = 'id') => {
  return validateParams(Joi.object({
    [paramName]: validationSchemas.uuid
  }));
};

/**
 * Validate pagination query
 */
export const validatePagination = validateQuery(validationSchemas.pagination);

/**
 * Validate date range query
 */
export const validateDateRange = validateQuery(validationSchemas.dateRange);
