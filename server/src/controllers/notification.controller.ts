import { Request, Response, NextFunction } from 'express';
import { NotificationService } from '../services/notification.service';
import { CreateNotificationData } from '../types/notification';

export class NotificationController {
  private notificationService: NotificationService;

  constructor() {
    this.notificationService = new NotificationService();
  }

  /**
   * Get notifications for the authenticated user
   */
  getNotifications = async (req: any, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { limit = 50, offset = 0, unread_only = false } = req.query;

      const result = await this.notificationService.getNotificationsByUser(
        userId,
        parseInt(limit as string),
        parseInt(offset as string),
        unread_only === 'true'
      );

      res.status(200).json(result);
    } catch (error: any) {
      next(error);
    }
  };

  /**
   * Get unread notification count
   */
  getUnreadCount = async (req: any, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const unreadCount = await this.notificationService.getUnreadCount(userId);

      res.status(200).json({
        success: true,
        data: { unread_count: unreadCount },
        message: 'Unread count retrieved successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error: any) {
      next(error);
    }
  };

  /**
   * Mark notification as read
   */
  markAsRead = async (req: any, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { notificationId } = req.params;

      const result = await this.notificationService.markAsRead(notificationId, userId);

      res.status(200).json(result);
    } catch (error: any) {
      next(error);
    }
  };

  /**
   * Mark all notifications as read
   */
  markAllAsRead = async (req: any, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await this.notificationService.markAllAsRead(userId);

      res.status(200).json(result);
    } catch (error: any) {
      next(error);
    }
  };

  /**
   * Delete notification
   */
  deleteNotification = async (req: any, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          success: false,
          error: { code: 'UNAUTHORIZED', message: 'User not authenticated' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { notificationId } = req.params;

      const result = await this.notificationService.deleteNotification(notificationId, userId);

      res.status(200).json(result);
    } catch (error: any) {
      next(error);
    }
  };

  /**
   * Create notification (admin only)
   */
  createNotification = async (req: any, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.userId;
      const userRole = req.user?.role;

      if (!userId || userRole !== 'hr') {
        res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Only HR users can create notifications' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const notificationData: CreateNotificationData = req.body;

      // Validate required fields
      if (!notificationData.user_id || !notificationData.title || !notificationData.message || !notificationData.type) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Missing required fields: user_id, title, message, type' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await this.notificationService.createNotification(notificationData);

      res.status(201).json(result);
    } catch (error: any) {
      next(error);
    }
  };

  /**
   * Create bulk notification (admin only)
   */
  createBulkNotification = async (req: any, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.userId;
      const userRole = req.user?.role;

      if (!userId || userRole !== 'hr') {
        res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Only HR users can create bulk notifications' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { user_ids, title, message, type, ...options } = req.body;

      // Validate required fields
      if (!user_ids || !Array.isArray(user_ids) || user_ids.length === 0 || !title || !message || !type) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Missing required fields: user_ids (array), title, message, type' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await this.notificationService.createBulkNotification(
        user_ids,
        title,
        message,
        type,
        options
      );

      res.status(201).json(result);
    } catch (error: any) {
      next(error);
    }
  };

  /**
   * Notify department heads (admin only)
   */
  notifyDepartmentHeads = async (req: any, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.userId;
      const userRole = req.user?.role;

      if (!userId || userRole !== 'hr') {
        res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Only HR users can notify department heads' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { title, message, type, ...options } = req.body;

      // Validate required fields
      if (!title || !message || !type) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Missing required fields: title, message, type' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await this.notificationService.notifyDepartmentHeads(title, message, type, options);

      res.status(201).json(result);
    } catch (error: any) {
      next(error);
    }
  };

  /**
   * Notify HR users (admin only)
   */
  notifyHRUsers = async (req: any, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.userId;
      const userRole = req.user?.role;

      if (!userId || userRole !== 'hr') {
        res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Only HR users can notify HR users' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const { title, message, type, ...options } = req.body;

      // Validate required fields
      if (!title || !message || !type) {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Missing required fields: title, message, type' },
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await this.notificationService.notifyHRUsers(title, message, type, options);

      res.status(201).json(result);
    } catch (error: any) {
      next(error);
    }
  };
}