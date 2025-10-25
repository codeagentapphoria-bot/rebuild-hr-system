/**
 * Employee Routes
 * 
 * This module defines all routes related to employee management
 * for the HR Management System.
 */

import { Router } from 'express';
import { EmployeeController } from '../controllers/employee.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const employeeController = new EmployeeController();
const router = Router();

// All employee routes require authentication
router.use(jwtAuthMiddleware.authenticate as any);

// Employee CRUD routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), employeeController.createEmployee.bind(employeeController));
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), employeeController.getAllEmployees.bind(employeeController));
router.get('/department/:departmentId', jwtAuthMiddleware.requireRole(['hr', 'department_head']), employeeController.getEmployeesByDepartment.bind(employeeController));
router.get('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']), employeeController.getEmployeeById.bind(employeeController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeController.updateEmployee.bind(employeeController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeController.deleteEmployee.bind(employeeController));

export default router;
