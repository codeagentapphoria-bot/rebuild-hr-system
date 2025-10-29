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

// Employee role-specific routes (for employees to access their own data) - MUST BE BEFORE /:id route
router.get('/dashboard', jwtAuthMiddleware.requireRole(['employee']), employeeController.getDashboardData.bind(employeeController));
router.get('/attendance-summary', jwtAuthMiddleware.requireRole(['employee']), employeeController.getAttendanceSummary.bind(employeeController));
router.get('/leave-balance', jwtAuthMiddleware.requireRole(['employee']), employeeController.getLeaveBalance.bind(employeeController));
router.get('/pending-requests', jwtAuthMiddleware.requireRole(['employee']), employeeController.getPendingRequests.bind(employeeController));
router.get('/overtime-requests', jwtAuthMiddleware.requireRole(['employee']), employeeController.getOvertimeRequests.bind(employeeController));
router.post('/overtime-requests', jwtAuthMiddleware.requireRole(['employee']), employeeController.submitOvertimeRequest.bind(employeeController));
router.put('/overtime-requests/:id', jwtAuthMiddleware.requireRole(['employee']), employeeController.updateOvertimeRequest.bind(employeeController));
router.delete('/overtime-requests/:id', jwtAuthMiddleware.requireRole(['employee']), employeeController.cancelOvertimeRequest.bind(employeeController));
router.get('/time-corrections', jwtAuthMiddleware.requireRole(['employee']), employeeController.getTimeCorrections.bind(employeeController));
router.post('/time-corrections', jwtAuthMiddleware.requireRole(['employee']), employeeController.submitTimeCorrectionRequest.bind(employeeController));
// Clock in/out removed - only available through kiosk system
router.get('/attendance-history', jwtAuthMiddleware.requireRole(['employee']), employeeController.getAttendanceHistory.bind(employeeController));
router.get('/payroll-records', jwtAuthMiddleware.requireRole(['employee']), employeeController.getPayrollRecords.bind(employeeController));
router.get('/payroll-summary', jwtAuthMiddleware.requireRole(['employee']), employeeController.getPayrollSummary.bind(employeeController));
router.get('/payroll-records/:id/download', jwtAuthMiddleware.requireRole(['employee']), employeeController.downloadPaystub.bind(employeeController));

// Employee CRUD routes - /:id route MUST BE LAST to avoid catching specific routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), employeeController.createEmployee.bind(employeeController));
router.post('/bulk-import', jwtAuthMiddleware.requireRole(['hr']), employeeController.bulkImportEmployees.bind(employeeController));
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), employeeController.getAllEmployees.bind(employeeController));
router.get('/department/:departmentId', jwtAuthMiddleware.requireRole(['hr', 'department_head']), employeeController.getEmployeesByDepartment.bind(employeeController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeController.updateEmployee.bind(employeeController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), employeeController.deleteEmployee.bind(employeeController));
router.delete('/:id/permanent', jwtAuthMiddleware.requireRole(['hr']), employeeController.hardDeleteEmployee.bind(employeeController));
router.patch('/:id/reactivate', jwtAuthMiddleware.requireRole(['hr']), employeeController.reactivateEmployee.bind(employeeController));
router.get('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head', 'employee']), employeeController.getEmployeeById.bind(employeeController));

export default router;
