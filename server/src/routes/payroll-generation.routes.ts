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
 * @route POST /api/payroll/generate/trigger
 * @desc Manually trigger payroll generation (for testing)
 * @access HR only
 */
router.post(
  '/generate/trigger',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.triggerPayrollGeneration.bind(payrollGenerationController)
);

/**
 * @route GET /api/payroll/generate/scheduler/status
 * @desc Get payroll scheduler status
 * @access HR only
 */
router.get(
  '/generate/scheduler/status',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.getSchedulerStatus.bind(payrollGenerationController)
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

/**
 * @route POST /api/payroll/reprocess/:periodId
 * @desc Reprocess payroll for a period
 * @access HR only
 */
router.post(
  '/reprocess/:periodId',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.reprocessPayrollPeriod.bind(payrollGenerationController)
);

/**
 * @route POST /api/payroll/send-for-review/:periodId
 * @desc Send payroll for department review
 * @access HR only
 */
router.post(
  '/send-for-review/:periodId',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.sendPayrollForReview.bind(payrollGenerationController)
);

/**
 * @route GET /api/payroll/department-approval-status/:periodId
 * @desc Get department approval status for a payroll period
 * @access HR only
 */
router.get(
  '/department-approval-status/:periodId',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.getDepartmentApprovalStatus.bind(payrollGenerationController)
);

/**
 * @route POST /api/payroll/approve/:periodId
 * @desc HR approves payroll period (final approval)
 * @access HR only
 */
router.post(
  '/approve/:periodId',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.approvePayrollPeriod.bind(payrollGenerationController)
);

/**
 * @route POST /api/payroll/distribute/:periodId
 * @desc Distribute payroll to employees
 * @access HR only
 */
router.post(
  '/distribute/:periodId',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.distributePayroll.bind(payrollGenerationController)
);

/**
 * @route POST /api/payroll/complete/:periodId
 * @desc Complete payroll period (final step)
 * @access HR only
 */
router.post(
  '/complete/:periodId',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollGenerationController.completePayrollPeriod.bind(payrollGenerationController)
);

export default router;
