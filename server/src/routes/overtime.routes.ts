/**
 * Overtime Routes
 * 
 * This module defines API routes for overtime request management,
 * including creating, updating, and retrieving overtime requests.
 */

import { Router } from 'express';
import { overtimeController } from '../controllers/overtime.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// Apply authentication middleware to all overtime routes
router.use(jwtAuthMiddleware.authenticate as any);

// Specific routes (must come before /:id to avoid conflicts)
router.post('/', overtimeController.createOvertimeRequest.bind(overtimeController));
router.get('/my', overtimeController.getMyOvertimeRequests.bind(overtimeController));
router.get('/pending/list', jwtAuthMiddleware.requireRole(['hr', 'department_head']), overtimeController.getPendingOvertimeRequests.bind(overtimeController));

// HR and Department Head only routes
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), overtimeController.getAllOvertimeRequests.bind(overtimeController));

// ID-based routes (must come last)
router.get('/:id', overtimeController.getOvertimeRequest.bind(overtimeController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head']), overtimeController.updateOvertimeRequest.bind(overtimeController));

// Approval workflow routes
router.post('/:id/approve', jwtAuthMiddleware.requireRole(['hr', 'department_head']), overtimeController.approveOvertimeRequest.bind(overtimeController));
router.post('/:id/deny', jwtAuthMiddleware.requireRole(['hr', 'department_head']), overtimeController.denyOvertimeRequest.bind(overtimeController));

export default router;
