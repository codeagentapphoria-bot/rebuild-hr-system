/**
 * Employee Leave Balance Routes
 * 
 * This module defines API routes for employee leave balance management.
 */

import { Router } from 'express';
import { employeeLeaveBalanceController } from '../controllers/employee-leave-balance.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// Apply authentication middleware to all employee leave balance routes
router.use(jwtAuthMiddleware.authenticate as any);

// Employee leave balance routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), employeeLeaveBalanceController.createEmployeeLeaveBalance.bind(employeeLeaveBalanceController));
router.get('/my', employeeLeaveBalanceController.getMyLeaveBalances.bind(employeeLeaveBalanceController));
router.get('/:id', employeeLeaveBalanceController.getEmployeeLeaveBalanceById.bind(employeeLeaveBalanceController));

// HR and Department Head only routes
router.get('/user/:user_id', jwtAuthMiddleware.requireRole(['hr', 'department_head']), employeeLeaveBalanceController.getLeaveBalancesByUser.bind(employeeLeaveBalanceController));
router.get('/', jwtAuthMiddleware.requireRole(['hr']), employeeLeaveBalanceController.getAllEmployeeLeaveBalances.bind(employeeLeaveBalanceController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeLeaveBalanceController.updateEmployeeLeaveBalance.bind(employeeLeaveBalanceController));
router.post('/initialize', jwtAuthMiddleware.requireRole(['hr']), employeeLeaveBalanceController.initializeLeaveBalancesForEmployee.bind(employeeLeaveBalanceController));

// Delete routes
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeLeaveBalanceController.softDeleteEmployeeLeaveBalance.bind(employeeLeaveBalanceController));
router.delete('/:id/permanent', jwtAuthMiddleware.requireRole(['hr']), employeeLeaveBalanceController.hardDeleteEmployeeLeaveBalance.bind(employeeLeaveBalanceController));
router.patch('/:id/reactivate', jwtAuthMiddleware.requireRole(['hr']), employeeLeaveBalanceController.reactivateEmployeeLeaveBalance.bind(employeeLeaveBalanceController));

export default router;
