import { Router } from 'express';
import { DepartmentHeadController } from '../controllers/department-head.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();
const departmentHeadController = new DepartmentHeadController();

// Apply authentication to all routes
router.use(jwtAuthMiddleware.authenticate);

// Simple role check middleware
const requireHR = (req: any, res: any, next: any) => {
  if (req.user?.role !== 'hr') {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. HR role required.',
      timestamp: new Date().toISOString()
    });
  }
  next();
};

// Apply role-based access control
router.use(requireHR);

/**
 * @route GET /api/department-heads
 * @desc Get all department heads
 * @access HR only
 */
router.get('/', (req, res, next) => {
  departmentHeadController.getAllDepartmentHeads(req, res, next);
});

/**
 * @route GET /api/department-heads/:id
 * @desc Get department head by ID
 * @access HR only
 */
router.get('/:id', (req, res, next) => {
  departmentHeadController.getDepartmentHeadById(req, res, next);
});

/**
 * @route POST /api/department-heads
 * @desc Create new department head
 * @access HR only
 */
router.post('/', (req, res, next) => {
  departmentHeadController.createDepartmentHead(req, res, next);
});

/**
 * @route POST /api/department-heads/bulk-import
 * @desc Bulk import department heads
 * @access HR only
 */
router.post('/bulk-import', (req, res, next) => {
  departmentHeadController.bulkImportDepartmentHeads(req, res, next);
});

/**
 * @route PUT /api/department-heads/:id
 * @desc Update department head
 * @access HR only
 */
router.put('/:id', (req, res, next) => {
  departmentHeadController.updateDepartmentHead(req, res, next);
});

/**
 * @route DELETE /api/department-heads/:id
 * @desc Delete department head
 * @access HR only
 */
router.delete('/:id', (req, res, next) => {
  departmentHeadController.deleteDepartmentHead(req, res, next);
});

/**
 * @route GET /api/department-heads/department/:departmentId
 * @desc Get department heads by department
 * @access HR only
 */
router.get('/department/:departmentId', (req, res, next) => {
  departmentHeadController.getDepartmentHeadsByDepartment(req, res, next);
});

/**
 * @route PATCH /api/department-heads/:id/reactivate
 * @desc Reactivate department head
 * @access HR only
 */
router.patch('/:id/reactivate', (req, res, next) => {
  departmentHeadController.reactivateDepartmentHead(req, res, next);
});

/**
 * @route DELETE /api/department-heads/:id/permanent
 * @desc Permanently delete department head
 * @access HR only
 */
router.delete('/:id/permanent', (req, res, next) => {
  departmentHeadController.hardDeleteDepartmentHead(req, res, next);
});

export default router;
