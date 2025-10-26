import { Router } from 'express';
import { ReportsController } from '../controllers/reports.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();
const reportsController = new ReportsController();

// Apply authentication to all routes
router.use(jwtAuthMiddleware.authenticate);

// Reports routes (HR only)
router.get('/dashboard-stats', jwtAuthMiddleware.requireRole(['hr']), reportsController.getDashboardStats.bind(reportsController));

export default router;
