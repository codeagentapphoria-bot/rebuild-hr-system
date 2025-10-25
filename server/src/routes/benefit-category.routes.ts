/**
 * Benefit Category Routes
 * 
 * This module defines the API routes for benefit category management operations.
 */

import { Router } from 'express';
import { benefitCategoryController } from '../controllers/benefit-category.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// All benefit category routes require authentication
router.use(jwtAuthMiddleware.authenticate as any);

// Benefit category CRUD routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), benefitCategoryController.createBenefitCategory.bind(benefitCategoryController));
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), benefitCategoryController.getAllBenefitCategories.bind(benefitCategoryController));
router.get('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head']), benefitCategoryController.getBenefitCategoryById.bind(benefitCategoryController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), benefitCategoryController.updateBenefitCategory.bind(benefitCategoryController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), benefitCategoryController.deleteBenefitCategory.bind(benefitCategoryController));

export default router;
