import { Router } from 'express';
import { DepartmentDashboardController } from '../controllers/department-dashboard.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();
const dashboardController = new DepartmentDashboardController();

// Apply authentication to all routes
router.use(jwtAuthMiddleware.authenticate);

// Department head dashboard routes
router.get('/stats', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getDepartmentStats.bind(dashboardController));
router.get('/department-info', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getDepartmentInfo.bind(dashboardController));
router.get('/employees', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getDepartmentEmployees.bind(dashboardController));
router.get('/attendance', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getDepartmentAttendance.bind(dashboardController));
router.get('/pending-approvals', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getPendingApprovals.bind(dashboardController));
router.get('/recent-activities', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getRecentActivities.bind(dashboardController));
router.get('/pending-requests/leave', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getLeaveRequests.bind(dashboardController));
router.get('/pending-requests/overtime', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getPendingOvertimeRequests.bind(dashboardController));
router.get('/pending-requests/time-corrections', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getPendingTimeCorrectionRequests.bind(dashboardController));
router.put('/requests/leave/:id/approve', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.approveLeaveRequest.bind(dashboardController));
router.put('/requests/leave/:id/deny', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.denyLeaveRequest.bind(dashboardController));
router.put('/requests/overtime/:id/approve', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.approveOvertimeRequest.bind(dashboardController));
router.put('/requests/overtime/:id/deny', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.denyOvertimeRequest.bind(dashboardController));

// Payroll endpoints for department heads
router.get('/payroll-periods', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getPayrollPeriods.bind(dashboardController));
router.get('/payroll-periods/approved', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getApprovedPayrollPeriods.bind(dashboardController));
router.get('/payroll', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.getDepartmentPayroll.bind(dashboardController));
router.put('/payroll/approve', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.approvePayroll.bind(dashboardController));
router.put('/payroll/request-hr-review', jwtAuthMiddleware.requireRole(['department_head']), dashboardController.requestHRReview.bind(dashboardController));

export default router;
