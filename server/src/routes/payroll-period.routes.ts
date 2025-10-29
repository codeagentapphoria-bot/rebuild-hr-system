/**
 * Payroll Period Routes
 * 
 * This module defines all routes related to payroll period management.
 */

import { Router } from 'express';
import { payrollPeriodController } from '../controllers/payroll-period.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';
import { validatePayrollPeriod } from '../middleware/validation/payroll-validation.middleware';

const router = Router();

// Apply authentication to all routes
router.use(jwtAuthMiddleware.authenticate);

/**
 * @route POST /api/payroll/periods
 * @desc Create payroll period
 * @access HR only
 */
router.post(
  '/',
  jwtAuthMiddleware.requireRole(['hr']),
  validatePayrollPeriod,
  payrollPeriodController.createPayrollPeriod.bind(payrollPeriodController)
);

/**
 * @route GET /api/payroll/periods
 * @desc Get all payroll periods
 * @access HR, Department Head
 */
router.get(
  '/',
  jwtAuthMiddleware.requireRole(['hr', 'department_head']),
  payrollPeriodController.getAllPayrollPeriods.bind(payrollPeriodController)
);

/**
 * @route GET /api/payroll/periods/status/:status
 * @desc Get payroll periods by status
 * @access HR, Department Head
 */
router.get(
  '/status/:status',
  jwtAuthMiddleware.requireRole(['hr', 'department_head']),
  payrollPeriodController.getPayrollPeriodsByStatus.bind(payrollPeriodController)
);

/**
 * @route GET /api/payroll/periods/:id
 * @desc Get payroll period by ID
 * @access HR, Department Head
 */
router.get(
  '/:id',
  jwtAuthMiddleware.requireRole(['hr', 'department_head']),
  payrollPeriodController.getPayrollPeriodById.bind(payrollPeriodController)
);

/**
 * @route GET /api/payroll/periods/:id/download
 * @desc Download combined paystubs PDF for a payroll period
 * @access HR (all employees), Department Head (department-only)
 */
router.get(
  '/:id/download',
  jwtAuthMiddleware.requireRole(['hr', 'department_head']),
  payrollPeriodController.downloadCombinedPaystubs.bind(payrollPeriodController)
);

/**
 * @route PUT /api/payroll/periods/:id
 * @desc Update payroll period
 * @access HR only
 */
router.put(
  '/:id',
  jwtAuthMiddleware.requireRole(['hr']),
  validatePayrollPeriod,
  payrollPeriodController.updatePayrollPeriod.bind(payrollPeriodController)
);

/**
 * @route DELETE /api/payroll/periods/:id
 * @desc Delete payroll period
 * @access HR only
 */
router.delete(
  '/:id',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollPeriodController.deletePayrollPeriod.bind(payrollPeriodController)
);

/**
 * @route PUT /api/payroll/periods/:id/status
 * @desc Update payroll period status
 * @access HR only
 */
router.put(
  '/:id/status',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollPeriodController.updatePayrollPeriodStatus.bind(payrollPeriodController)
);

/**
 * @route POST /api/payroll/periods/:id/generate
 * @desc Mark payroll period as generated
 * @access HR only
 */
router.post(
  '/:id/generate',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollPeriodController.markPayrollPeriodGenerated.bind(payrollPeriodController)
);

/**
 * @route POST /api/payroll/periods/:id/complete
 * @desc Mark payroll period as completed
 * @access HR only
 */
router.post(
  '/:id/complete',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollPeriodController.markPayrollPeriodCompleted.bind(payrollPeriodController)
);

export default router;
