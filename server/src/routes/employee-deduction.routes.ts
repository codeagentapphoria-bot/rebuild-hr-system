/**
 * Employee Deduction Routes
 * 
 * This module defines the API routes for employee deduction management operations.
 */

import { Router } from 'express';
import { employeeDeductionController } from '../controllers/employee-deduction.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// All employee deduction routes require authentication
router.use(jwtAuthMiddleware.authenticate as any);

// Employee deduction CRUD routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), employeeDeductionController.createEmployeeDeduction.bind(employeeDeductionController));
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), employeeDeductionController.getAllEmployeeDeductions.bind(employeeDeductionController));
router.get('/user/:userId', jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']), employeeDeductionController.getEmployeeDeductionsByUser.bind(employeeDeductionController));
router.get('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']), employeeDeductionController.getEmployeeDeductionById.bind(employeeDeductionController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeDeductionController.updateEmployeeDeduction.bind(employeeDeductionController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeDeductionController.removeEmployeeDeduction.bind(employeeDeductionController));

// Employee deduction management routes
router.post('/:id/payment', jwtAuthMiddleware.requireRole(['hr']), employeeDeductionController.recordDeductionPayment.bind(employeeDeductionController));

// Deduction activation/deactivation routes
router.post('/:id/activate', jwtAuthMiddleware.requireRole(['hr']), employeeDeductionController.activateEmployeeDeduction.bind(employeeDeductionController));
router.post('/:id/deactivate', jwtAuthMiddleware.requireRole(['hr']), employeeDeductionController.deactivateEmployeeDeduction.bind(employeeDeductionController));

// Payment recording route
router.post('/:id/record-payment', jwtAuthMiddleware.requireRole(['hr']), employeeDeductionController.recordPayment.bind(employeeDeductionController));

export default router;
