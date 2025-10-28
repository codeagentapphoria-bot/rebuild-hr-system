/**
 * Department Routes
 * 
 * This module defines all routes related to department management
 * for the HR Management System.
 */

import { Router } from 'express';
import { DepartmentController } from '../controllers/department.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const departmentController = new DepartmentController();
const router = Router();

// All department routes require authentication
router.use(jwtAuthMiddleware.authenticate as any);

// Department CRUD routes
router.post('/', jwtAuthMiddleware.requireRole(['hr']), departmentController.createDepartment.bind(departmentController));
router.get('/', jwtAuthMiddleware.requireRole(['hr', 'department_head']), departmentController.getAllDepartments.bind(departmentController));
router.get('/without-heads', jwtAuthMiddleware.requireRole(['hr']), departmentController.getDepartmentsWithoutHeads.bind(departmentController));
// Bulk import organization units (departments + heads + employees)
router.post('/bulk-import-organization', jwtAuthMiddleware.requireRole(['hr']), (req, res, next) => {
  // Defer to controller via any for typing simplicity
  (departmentController as any).bulkImportOrganization?.(req, res, next);
});
router.get('/:id', jwtAuthMiddleware.requireRole(['hr', 'department_head']), departmentController.getDepartmentById.bind(departmentController));
router.put('/:id', jwtAuthMiddleware.requireRole(['hr']), departmentController.updateDepartment.bind(departmentController));
router.delete('/:id', jwtAuthMiddleware.requireRole(['hr']), departmentController.deleteDepartment.bind(departmentController));

export default router;
