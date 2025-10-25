/**
 * Deduction Category Routes
 * 
 * This module defines the API routes for deduction category management operations.
 */

import { Router } from 'express';
import { deductionCategoryController } from '../controllers/deduction-category.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// All deduction category routes require authentication
router.use(jwtAuthMiddleware.authenticate as any);

// Deduction category CRUD routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), deductionCategoryController.createDeductionCategory.bind(deductionCategoryController));
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), deductionCategoryController.getAllDeductionCategories.bind(deductionCategoryController));
router.get('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head']), deductionCategoryController.getDeductionCategoryById.bind(deductionCategoryController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), deductionCategoryController.updateDeductionCategory.bind(deductionCategoryController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), deductionCategoryController.deleteDeductionCategory.bind(deductionCategoryController));

export default router;
