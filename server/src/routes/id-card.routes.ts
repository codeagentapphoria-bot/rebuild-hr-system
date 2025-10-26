/**
 * ID Card Routes
 * 
 * This module defines API routes for ID card management,
 * including generating, retrieving, and managing employee ID cards.
 */

import { Router } from 'express';
import { idCardController } from '../controllers/id-card.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// Apply authentication middleware to all ID card routes
router.use(jwtAuthMiddleware.authenticate as any);

// ID card generation routes
router.post('/generate/bulk', jwtAuthMiddleware.requireRole(['hr']), idCardController.generateBulkIDCards.bind(idCardController));
router.post('/generate/:employeeId', jwtAuthMiddleware.requireRole(['hr', 'department_head']), idCardController.generateIDCard.bind(idCardController));

// ID card retrieval routes
router.get('/employee/:employeeId', idCardController.getIDCardByEmployeeId.bind(idCardController));
router.get('/', jwtAuthMiddleware.requireRole(['hr']), idCardController.getAllIDCards.bind(idCardController));

// ID card management routes
router.patch('/deactivate/:employeeId', jwtAuthMiddleware.requireRole(['hr']), idCardController.deactivateIDCard.bind(idCardController));

// ID card download and preview routes
router.get('/download/:employeeId', idCardController.downloadIDCard.bind(idCardController));
router.get('/preview/:employeeId', idCardController.previewIDCard.bind(idCardController));

export default router;
