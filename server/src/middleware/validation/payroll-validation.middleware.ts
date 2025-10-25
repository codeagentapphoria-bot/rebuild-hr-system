/**
 * Payroll Validation Middleware
 * 
 * This middleware handles validation for payroll-related requests.
 */

import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';

/**
 * Validation schema for payroll period
 */
const payrollPeriodSchema = Joi.object({
  period_name: Joi.string().required().min(1).max(50),
  start_date: Joi.date().required(),
  end_date: Joi.date().required().min(Joi.ref('start_date')),
  total_working_days: Joi.number().integer().min(1).required(),
  total_working_hours: Joi.number().min(1).required(),
  created_by: Joi.string().uuid().required()
});

/**
 * Validation schema for payroll record
 */
const payrollRecordSchema = Joi.object({
  payroll_period_id: Joi.string().uuid().required(),
  user_id: Joi.string().uuid().required(),
  employee_name: Joi.string().required().min(1).max(255),
  employee_id_number: Joi.string().required().min(1).max(50),
  department_name: Joi.string().required().min(1).max(255),
  monthly_salary: Joi.number().min(0).required(),
  total_worked_hours: Joi.number().min(0).default(0),
  total_overtime_hours: Joi.number().min(0).default(0),
  total_hours: Joi.number().min(0).required(),
  gross_pay: Joi.number().min(0).required(),
  total_benefits: Joi.number().min(0).default(0),
  total_deductions: Joi.number().min(0).default(0),
  net_pay: Joi.number().required(),
  department_head_id: Joi.string().uuid().optional()
});

/**
 * Validation schema for payroll generation
 */
const payrollGenerationSchema = Joi.object({
  period_name: Joi.string().required().min(1).max(50),
  start_date: Joi.date().required(),
  end_date: Joi.date().required().min(Joi.ref('start_date')),
  created_by: Joi.string().uuid().required()
});

/**
 * Validation schema for payroll approval
 */
const payrollApprovalSchema = Joi.object({
  approved_by: Joi.string().uuid().required(),
  notes: Joi.string().max(500).optional()
});

/**
 * Validation schema for payroll distribution
 */
const payrollDistributionSchema = Joi.object({
  distributed_by: Joi.string().uuid().required(),
  notes: Joi.string().max(500).optional()
});

/**
 * Validate payroll period request
 */
export const validatePayrollPeriod = (req: Request, res: Response, next: NextFunction): void => {
  const { error } = payrollPeriodSchema.validate(req.body);
  
  if (error) {
    res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details.map(detail => detail.message),
      timestamp: new Date().toISOString()
    });
    return;
  }
  
  next();
};

/**
 * Validate payroll record request
 */
export const validatePayrollRecord = (req: Request, res: Response, next: NextFunction): void => {
  const { error } = payrollRecordSchema.validate(req.body);
  
  if (error) {
    res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details.map(detail => detail.message),
      timestamp: new Date().toISOString()
    });
    return;
  }
  
  next();
};

/**
 * Validate payroll generation request
 */
export const validatePayrollGeneration = (req: Request, res: Response, next: NextFunction): void => {
  const { error } = payrollGenerationSchema.validate(req.body);
  
  if (error) {
    res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details.map(detail => detail.message),
      timestamp: new Date().toISOString()
    });
    return;
  }
  
  next();
};

/**
 * Validate payroll approval request
 */
export const validatePayrollApproval = (req: Request, res: Response, next: NextFunction): void => {
  const { error } = payrollApprovalSchema.validate(req.body);
  
  if (error) {
    res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details.map(detail => detail.message),
      timestamp: new Date().toISOString()
    });
    return;
  }
  
  next();
};

/**
 * Validate payroll distribution request
 */
export const validatePayrollDistribution = (req: Request, res: Response, next: NextFunction): void => {
  const { error } = payrollDistributionSchema.validate(req.body);
  
  if (error) {
    res.status(400).json({
      success: false,
      message: 'Validation error',
      details: error.details.map(detail => detail.message),
      timestamp: new Date().toISOString()
    });
    return;
  }
  
  next();
};
