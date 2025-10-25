/**
 * Payroll Generation Routes
 * 
 * This module defines all routes related to payroll generation and processing.
 */

import { Router } from 'express';
import { payrollGenerationController } from '../controllers/payroll-generation.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// Apply authentication to all routes
router.use(jwtAuthMiddleware.authenticate);

/**
 * @route POST /api/payroll/generate
 * @desc Generate payroll for a period
 * @access HR only
 */
router.post(
  '/generate',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.generatePayroll.bind(payrollGenerationController)
);

/**
 * @route GET /api/payroll/generate/status/:periodId
 * @desc Get payroll generation status
 * @access HR, Department Head
 */
router.get(
  '/status/:periodId',
  jwtAuthMiddleware.requireRole(['hr', 'department_head']),
  payrollGenerationController.getPayrollGenerationStatus.bind(payrollGenerationController)
);

/**
 * @route GET /api/payroll/generate/records/:periodId
 * @desc Get payroll records for a period
 * @access HR, Department Head
 */
router.get(
  '/records/:periodId',
  jwtAuthMiddleware.requireRole(['hr', 'department_head']),
  payrollGenerationController.getPayrollRecordsForPeriod.bind(payrollGenerationController)
);

/**
 * @route POST /api/payroll/approve/department/:periodId
 * @desc Approve payroll period (Department Head)
 * @access Department Head only
 */
router.post(
  '/approve/department/:periodId',
  jwtAuthMiddleware.requireRole(['department_head']),
  payrollGenerationController.approvePayrollPeriodDepartment.bind(payrollGenerationController)
);

/**
 * @route POST /api/payroll/approve/hr/:periodId
 * @desc Approve payroll period (HR)
 * @access HR only
 */
router.post(
  '/approve/hr/:periodId',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.approvePayrollPeriodHR.bind(payrollGenerationController)
);

/**
 * @route POST /api/payroll/distribute/:periodId
 * @desc Distribute payroll
 * @access HR only
 */
router.post(
  '/distribute/:periodId',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.distributePayroll.bind(payrollGenerationController)
);

export default router;
