/**
 * Employee Benefit Routes
 * 
 * This module defines the API routes for employee benefit management operations.
 */

import { Router } from 'express';
import { employeeBenefitController } from '../controllers/employee-benefit.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// All employee benefit routes require authentication
router.use(jwtAuthMiddleware.authenticate as any);

// Employee benefit CRUD routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), employeeBenefitController.createEmployeeBenefit.bind(employeeBenefitController));
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), employeeBenefitController.getAllEmployeeBenefits.bind(employeeBenefitController));
router.get('/user/:userId', jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']), employeeBenefitController.getEmployeeBenefitsByUser.bind(employeeBenefitController));
router.get('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']), employeeBenefitController.getEmployeeBenefitById.bind(employeeBenefitController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeBenefitController.updateEmployeeBenefit.bind(employeeBenefitController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeBenefitController.removeEmployeeBenefit.bind(employeeBenefitController));
router.delete('/:id/permanent', jwtAuthMiddleware.requireRole(['hr']), employeeBenefitController.hardDeleteEmployeeBenefit.bind(employeeBenefitController));

// Employee benefit management routes
router.post('/initialize/:userId', jwtAuthMiddleware.requireRole(['hr']), employeeBenefitController.initializeEmployeeBenefitsForEmployee.bind(employeeBenefitController));
router.post('/initialize-all', jwtAuthMiddleware.requireRole(['hr']), employeeBenefitController.initializeEmployeeBenefitsForAllEmployees.bind(employeeBenefitController));

// Benefit activation/deactivation routes
router.post('/:id/activate', jwtAuthMiddleware.requireRole(['hr']), employeeBenefitController.activateEmployeeBenefit.bind(employeeBenefitController));
router.post('/:id/deactivate', jwtAuthMiddleware.requireRole(['hr']), employeeBenefitController.deactivateEmployeeBenefit.bind(employeeBenefitController));
router.patch('/:id/reactivate', jwtAuthMiddleware.requireRole(['hr']), employeeBenefitController.reactivateEmployeeBenefit.bind(employeeBenefitController));

export default router;
