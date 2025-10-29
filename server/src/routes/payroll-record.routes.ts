/**
 * Payroll Record Routes
 * 
 * This module defines all routes related to payroll record management.
 */

import { Router } from 'express';
import { payrollRecordController } from '../controllers/payroll-record.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';
import { validatePayrollRecord } from '../middleware/validation/payroll-validation.middleware';

const router = Router();

// Apply authentication to all routes
router.use(jwtAuthMiddleware.authenticate);

/**
 * @route GET /api/payroll/records
 * @desc Get all payroll records with optional filtering
 * @access HR, Department Head
 */
router.get(
  '/',
  jwtAuthMiddleware.requireRole(['hr', 'department_head']),
  payrollRecordController.getAllPayrollRecords.bind(payrollRecordController)
);

/**
 * @route POST /api/payroll/records
 * @desc Create payroll record
 * @access HR only
 */
router.post(
  '/',
  jwtAuthMiddleware.requireRole(['hr']),
  validatePayrollRecord,
  payrollRecordController.createPayrollRecord.bind(payrollRecordController)
);

/**
 * @route GET /api/payroll/records/period/:periodId
 * @desc Get payroll records by period
 * @access HR, Department Head
 */
router.get(
  '/period/:periodId',
  jwtAuthMiddleware.requireRole(['hr', 'department_head']),
  payrollRecordController.getPayrollRecordsByPeriod.bind(payrollRecordController)
);

/**
 * @route GET /api/payroll/records/user/:userId
 * @desc Get payroll records by user
 * @access HR, Department Head, Employee (own records only)
 */
router.get(
  '/user/:userId',
  jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']),
  payrollRecordController.getPayrollRecordsByUser.bind(payrollRecordController)
);

/**
 * @route GET /api/payroll/records/status/:status
 * @desc Get payroll records by status
 * @access HR, Department Head
 */
router.get(
  '/status/:status',
  jwtAuthMiddleware.requireRole(['hr', 'department_head']),
  payrollRecordController.getPayrollRecordsByStatus.bind(payrollRecordController)
);

/**
 * @route GET /api/payroll/records/:id
 * @desc Get payroll record by ID
 * @access HR, Department Head, Employee (own records only)
 */
router.get(
  '/:id',
  jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']),
  payrollRecordController.getPayrollRecordById.bind(payrollRecordController)
);

/**
 * @route GET /api/payroll/records/:id/paystub.pdf
 * @desc Download paystub PDF for a payroll record
 * @access HR, Department Head, Employee (own record only)
 */
router.get(
  '/:id/paystub.pdf',
  jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']),
  payrollRecordController.downloadPaystubPDF.bind(payrollRecordController)
);

/**
 * @route PUT /api/payroll/records/:id
 * @desc Update payroll record
 * @access HR only
 */
router.put(
  '/:id',
  jwtAuthMiddleware.requireRole(['hr']),
  validatePayrollRecord,
  payrollRecordController.updatePayrollRecord.bind(payrollRecordController)
);

/**
 * @route DELETE /api/payroll/records/:id
 * @desc Delete payroll record
 * @access HR only
 */
router.delete(
  '/:id',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollRecordController.deletePayrollRecord.bind(payrollRecordController)
);

/**
 * @route POST /api/payroll/records/:id/approve/department-head
 * @desc Approve payroll record by department head
 * @access Department Head only
 */
router.post(
  '/:id/approve/department-head',
  jwtAuthMiddleware.requireRole(['department_head']),
  payrollRecordController.approveByDepartmentHead.bind(payrollRecordController)
);

/**
 * @route POST /api/payroll/records/:id/approve/hr
 * @desc Approve payroll record by HR
 * @access HR only
 */
router.post(
  '/:id/approve/hr',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollRecordController.approveByHR.bind(payrollRecordController)
);

/**
 * @route POST /api/payroll/records/:id/distribute
 * @desc Mark payroll record as distributed
 * @access HR only
 */
router.post(
  '/:id/distribute',
  jwtAuthMiddleware.requireRole(['hr']),
  payrollRecordController.markAsDistributed.bind(payrollRecordController)
);

/**
 * @route GET /api/payroll/records/:recordId/benefits
 * @desc Get payroll benefits for a specific record
 * @access HR, Department Head, Employee (own records only)
 */
router.get(
  '/:recordId/benefits',
  jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']),
  payrollRecordController.getPayrollBenefits.bind(payrollRecordController)
);

/**
 * @route GET /api/payroll/records/:recordId/deductions
 * @desc Get payroll deductions for a specific record
 * @access HR, Department Head, Employee (own records only)
 */
router.get(
  '/:recordId/deductions',
  jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']),
  payrollRecordController.getPayrollDeductions.bind(payrollRecordController)
);

/**
 * @route GET /api/payroll/records/:recordId/leave-summary
 * @desc Get leave summary (total leave days and breakdown) for a payroll record
 * @access HR, Department Head, Employee (own records only)
 */
router.get(
  '/:recordId/leave-summary',
  jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']),
  payrollRecordController.getPayrollLeaveSummary.bind(payrollRecordController)
);

export default router;
