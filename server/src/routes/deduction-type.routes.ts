/**
 * Deduction Type Routes
 * 
 * This module defines the API routes for deduction type management operations.
 */

import { Router } from 'express';
import { deductionTypeController } from '../controllers/deduction-type.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();

// All deduction type routes require authentication
router.use(jwtAuthMiddleware.authenticate as any);

// Deduction type CRUD routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), deductionTypeController.createDeductionType.bind(deductionTypeController));
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), deductionTypeController.getAllDeductionTypes.bind(deductionTypeController));
router.get('/active', jwtAuthMiddleware.requireRole(['hr', 'department_head']), deductionTypeController.getActiveDeductionTypes.bind(deductionTypeController));
router.get('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head']), deductionTypeController.getDeductionTypeById.bind(deductionTypeController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), deductionTypeController.updateDeductionType.bind(deductionTypeController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), deductionTypeController.deleteDeductionType.bind(deductionTypeController));

export default router;
