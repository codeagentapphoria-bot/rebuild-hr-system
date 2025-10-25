/**
 * Time Correction Routes
 * 
 * This module defines API routes for time correction request management,
 * including creating, updating, and retrieving time correction requests.
 */

import { Router } from 'express';
import { timeCorrectionController } from '../controllers/time-correction.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// Apply authentication middleware to all time correction routes
router.use(jwtAuthMiddleware.authenticate as any);

// Time correction request routes
router.post('/', timeCorrectionController.createTimeCorrectionRequest.bind(timeCorrectionController));
router.get('/my', timeCorrectionController.getMyTimeCorrectionRequests.bind(timeCorrectionController));
router.get('/:id', timeCorrectionController.getTimeCorrectionRequest.bind(timeCorrectionController));

// HR and Department Head only routes
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), timeCorrectionController.getAllTimeCorrectionRequests.bind(timeCorrectionController));
router.get('/pending/list', jwtAuthMiddleware.requireRole(['hr', 'department_head']), timeCorrectionController.getPendingTimeCorrectionRequests.bind(timeCorrectionController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head']), timeCorrectionController.updateTimeCorrectionRequest.bind(timeCorrectionController));

// Approval workflow routes
router.post('/:id/approve', jwtAuthMiddleware.requireRole(['hr', 'department_head']), timeCorrectionController.approveTimeCorrectionRequest.bind(timeCorrectionController));
router.post('/:id/deny', jwtAuthMiddleware.requireRole(['hr', 'department_head']), timeCorrectionController.denyTimeCorrectionRequest.bind(timeCorrectionController));

export default router;
