/**
 * Benefit Type Routes
 * 
 * This module defines the API routes for benefit type management operations.
 */

import { Router } from 'express';
import { benefitTypeController } from '../controllers/benefit-type.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// All benefit type routes require authentication
router.use(jwtAuthMiddleware.authenticate as any);

// Benefit type CRUD routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), benefitTypeController.createBenefitType.bind(benefitTypeController));
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), benefitTypeController.getAllBenefitTypes.bind(benefitTypeController));
router.get('/active', jwtAuthMiddleware.requireRole(['hr', 'department_head']), benefitTypeController.getActiveBenefitTypes.bind(benefitTypeController));
router.get('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head']), benefitTypeController.getBenefitTypeById.bind(benefitTypeController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), benefitTypeController.updateBenefitType.bind(benefitTypeController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), benefitTypeController.deleteBenefitType.bind(benefitTypeController));

export default router;
