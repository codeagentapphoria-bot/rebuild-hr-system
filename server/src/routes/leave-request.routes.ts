/**
 * Leave Request Routes
 * 
 * This module defines API routes for leave request management.
 */

import { Router } from 'express';
import { leaveRequestController } from '../controllers/leave-request.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// Apply authentication middleware to all leave request routes
router.use(jwtAuthMiddleware.authenticate as any);

// Leave request routes
router.post('/', leaveRequestController.createLeaveRequest.bind(leaveRequestController));
router.get('/my', leaveRequestController.getMyLeaveRequests.bind(leaveRequestController));
router.get('/:id', leaveRequestController.getLeaveRequestById.bind(leaveRequestController));

// HR and Department Head only routes
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), leaveRequestController.getAllLeaveRequests.bind(leaveRequestController));
router.get('/pending/list', jwtAuthMiddleware.requireRole(['hr', 'department_head']), leaveRequestController.getPendingLeaveRequests.bind(leaveRequestController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head']), leaveRequestController.updateLeaveRequest.bind(leaveRequestController));

// Department Head approval routes
router.post('/:id/approve/department-head', jwtAuthMiddleware.requireRole(['department_head']), leaveRequestController.approveByDepartmentHead.bind(leaveRequestController));
router.post('/:id/deny/department-head', jwtAuthMiddleware.requireRole(['department_head']), leaveRequestController.denyByDepartmentHead.bind(leaveRequestController));

// HR approval routes
router.post('/:id/approve/hr', jwtAuthMiddleware.requireRole(['hr']), leaveRequestController.approveByHR.bind(leaveRequestController));
router.post('/:id/deny/hr', jwtAuthMiddleware.requireRole(['hr']), leaveRequestController.denyByHR.bind(leaveRequestController));

// Employee self-service routes
router.delete('/:id', leaveRequestController.cancelLeaveRequest.bind(leaveRequestController));

export default router;
