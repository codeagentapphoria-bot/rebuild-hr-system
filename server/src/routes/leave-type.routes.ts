/**
 * Leave Type Routes
 * 
 * This module defines API routes for leave type management.
 */

import { Router } from 'express';
import { leaveTypeController } from '../controllers/leave-type.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// Apply authentication middleware to all leave type routes
router.use(jwtAuthMiddleware.authenticate as any);

// Leave type CRUD routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), leaveTypeController.createLeaveType.bind(leaveTypeController));
router.get('/', leaveTypeController.getAllLeaveTypes.bind(leaveTypeController));
router.get('/gender', leaveTypeController.getLeaveTypesByGender.bind(leaveTypeController));
router.get('/:id', leaveTypeController.getLeaveTypeById.bind(leaveTypeController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), leaveTypeController.updateLeaveType.bind(leaveTypeController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), leaveTypeController.deleteLeaveType.bind(leaveTypeController));

export default router;
