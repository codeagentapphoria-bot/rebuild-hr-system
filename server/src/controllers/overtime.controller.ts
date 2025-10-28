/**
 * Overtime Controller
 * 
 * This controller handles HTTP requests for overtime request management,
 * including creating, updating, and retrieving overtime requests.
 */

import { Request, Response, NextFunction } from 'express';
import { overtimeService } from '../services/overtime.service';
import { AuthMiddlewareRequest } from '../types/auth';
import { CustomError } from '../utils/errors';
import { 
  CreateOvertimeRequest, 
  UpdateOvertimeRequest 
} from '../types/attendance';

export class OvertimeController {
  /**
   * Create overtime request
   */
  async createOvertimeRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { date, requested_hours, start_time, end_time, reason } = req.body;

      // Validate input
      if (!date || !requested_hours || !reason) {
        throw new CustomError('Missing required fields: date, requested_hours, reason', 400);
      }

      // Validate date format (YYYY-MM-DD)
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(date)) {
        throw new CustomError('Date must be in YYYY-MM-DD format', 400);
      }

      // Validate requested hours
      const hours = parseFloat(requested_hours);
      if (isNaN(hours) || hours <= 0 || hours > 12) {
        throw new CustomError('Requested hours must be between 1 and 12', 400);
      }

      // Validate time format if provided
      if (start_time) {
        const timeRegex = /^\d{2}:\d{2}:\d{2}$/;
        if (!timeRegex.test(start_time)) {
          throw new CustomError('Start time must be in HH:MM:SS format', 400);
        }
      }

      if (end_time) {
        const timeRegex = /^\d{2}:\d{2}:\d{2}$/;
        if (!timeRegex.test(end_time)) {
          throw new CustomError('End time must be in HH:MM:SS format', 400);
        }
      }

      const createData: CreateOvertimeRequest = {
        user_id: req.user.userId,
        date,
        requested_hours: hours,
        start_time,
        end_time,
        reason,
        requested_by: req.user.userId
      };

      const result = await overtimeService.createOvertimeRequest(createData);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(201).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update overtime request (approval/denial)
   */
  async updateOvertimeRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can approve overtime requests', 403);
      }

      const { id } = req.params;
      const { approved_hours, status, approval_notes } = req.body;

      // Validate input
      if (!status) {
        throw new CustomError('Status is required', 400);
      }

      if (!['approved', 'denied'].includes(status)) {
        throw new CustomError('Status must be either approved or denied', 400);
      }

      if (status === 'approved') {
        if (!approved_hours) {
          throw new CustomError('Approved hours is required when approving the request', 400);
        }

        const hours = parseFloat(approved_hours);
        if (isNaN(hours) || hours <= 0) {
          throw new CustomError('Approved hours must be greater than 0', 400);
        }
      }

      const updateData: UpdateOvertimeRequest = {
        approved_hours: status === 'approved' ? parseFloat(approved_hours) : undefined,
        status,
        approved_by: req.user.userId,
        approval_notes
      };

      const result = await overtimeService.updateOvertimeRequest(id, updateData);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get overtime request by ID
   */
  async getOvertimeRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const result = await overtimeService.getOvertimeRequest(id);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      // Check if user can access this overtime request
      const overtimeRequest = result.data!;
      if (req.user.role !== 'hr' && req.user.role !== 'department_head' && overtimeRequest.user_id !== req.user.userId) {
        throw new CustomError('Forbidden: You can only view your own overtime requests', 403);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get overtime requests for current user
   */
  async getMyOvertimeRequests(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { start_date, end_date } = req.query;

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (start_date && !dateRegex.test(start_date as string)) {
        throw new CustomError('Start date must be in YYYY-MM-DD format', 400);
      }
      if (end_date && !dateRegex.test(end_date as string)) {
        throw new CustomError('End date must be in YYYY-MM-DD format', 400);
      }

      const result = await overtimeService.getOvertimeRequestsByUser(
        req.user.userId,
        start_date as string,
        end_date as string
      );

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all overtime requests (HR and Department Head only)
   */
  async getAllOvertimeRequests(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can view all overtime requests', 403);
      }

      const { start_date, end_date } = req.query;

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (start_date && !dateRegex.test(start_date as string)) {
        throw new CustomError('Start date must be in YYYY-MM-DD format', 400);
      }
      if (end_date && !dateRegex.test(end_date as string)) {
        throw new CustomError('End date must be in YYYY-MM-DD format', 400);
      }

      const result = await overtimeService.getAllOvertimeRequests(
        start_date as string,
        end_date as string
      );

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get pending overtime requests (HR and Department Head only)
   */
  async getPendingOvertimeRequests(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can view pending overtime requests', 403);
      }

      const result = await overtimeService.getPendingOvertimeRequests();

      if (!result.success) {
        throw new CustomError(result.message, 500);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        data: result.data,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Approve overtime request
   */
  async approveOvertimeRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { id } = req.params;
      const { approved_hours, approval_notes } = req.body;

      if (!id) {
        throw new CustomError('Overtime request ID is required', 400);
      }

      if (approved_hours === undefined || approved_hours < 0) {
        throw new CustomError('Approved hours must be provided and non-negative', 400);
      }

      const result = await overtimeService.approveOvertimeRequest(
        id,
        req.user.userId,
        approved_hours,
        approval_notes
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Deny overtime request
   */
  async denyOvertimeRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { id } = req.params;
      const { approval_notes } = req.body;

      if (!id) {
        throw new CustomError('Overtime request ID is required', 400);
      }

      const result = await overtimeService.denyOvertimeRequest(
        id,
        req.user.userId,
        approval_notes
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      next(error);
    }
  }
}

// Export singleton instance
export const overtimeController = new OvertimeController();
