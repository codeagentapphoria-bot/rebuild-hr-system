import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

const router = Router();
const notificationController = new NotificationController();

// Apply authentication middleware to all routes
router.use(jwtAuthMiddleware.authenticate as any);

// Get notifications for authenticated user
router.get('/', notificationController.getNotifications);

// Get unread notification count
router.get('/unread-count', notificationController.getUnreadCount);

// Mark notification as read
router.patch('/:notificationId/read', notificationController.markAsRead);

// Mark all notifications as read
router.patch('/mark-all-read', notificationController.markAllAsRead);

// Delete notification
router.delete('/:notificationId', notificationController.deleteNotification);

// Admin routes (HR only)
router.post('/', notificationController.createNotification);
router.post('/bulk', notificationController.createBulkNotification);
router.post('/notify-department-heads', notificationController.notifyDepartmentHeads);
router.post('/notify-hr-users', notificationController.notifyHRUsers);

export default router;
