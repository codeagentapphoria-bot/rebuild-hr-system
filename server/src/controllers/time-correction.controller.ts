/**
 * Time Correction Controller
 * 
 * This controller handles HTTP requests for time correction request management,
 * including creating, updating, and retrieving time correction requests.
 */

import { Request, Response, NextFunction } from 'express';
import { timeCorrectionService } from '../services/time-correction.service';
import { AuthMiddlewareRequest } from '../types/auth';
import { CustomError } from '../utils/errors';
import { 
  CreateTimeCorrectionRequest, 
  UpdateTimeCorrectionRequest 
} from '../types/attendance';

export class TimeCorrectionController {
  /**
   * Create time correction request
   */
  async createTimeCorrectionRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { attendance_record_id, correction_type, requested_time, reason } = req.body;

      // Validate input
      if (!attendance_record_id || !correction_type || !requested_time || !reason) {
        throw new CustomError('Missing required fields: attendance_record_id, correction_type, requested_time, reason', 400);
      }

      // Validate correction type
      if (!['morning_in', 'morning_out', 'afternoon_in', 'afternoon_out'].includes(correction_type)) {
        throw new CustomError('Invalid correction type', 400);
      }

      // Validate time format
      const timeRegex = /^\d{2}:\d{2}:\d{2}$/;
      if (!timeRegex.test(requested_time)) {
        throw new CustomError('Requested time must be in HH:MM:SS format', 400);
      }

      // Validate time range (6:00 AM to 8:00 PM)
      const timeDecimal = parseFloat(requested_time.replace(':', '.'));
      if (timeDecimal < 6.0 || timeDecimal > 20.0) {
        throw new CustomError('Requested time must be between 6:00 AM and 8:00 PM', 400);
      }

      const createData: CreateTimeCorrectionRequest = {
        user_id: req.user.userId,
        attendance_record_id,
        correction_type,
        requested_time,
        reason
      };

      const result = await timeCorrectionService.createTimeCorrectionRequest(createData);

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
   * Update time correction request (approval/denial)
   */
  async updateTimeCorrectionRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can approve time correction requests', 403);
      }

      const { id } = req.params;
      const { approved_time, status, approval_comments } = req.body;

      // Validate input
      if (!status) {
        throw new CustomError('Status is required', 400);
      }

      if (!['approved', 'denied'].includes(status)) {
        throw new CustomError('Status must be either approved or denied', 400);
      }

      if (status === 'approved') {
        if (!approved_time) {
          throw new CustomError('Approved time is required when approving the request', 400);
        }

        // Validate time format
        const timeRegex = /^\d{2}:\d{2}:\d{2}$/;
        if (!timeRegex.test(approved_time)) {
          throw new CustomError('Approved time must be in HH:MM:SS format', 400);
        }

        // Validate time range (6:00 AM to 8:00 PM)
        const timeDecimal = parseFloat(approved_time.replace(':', '.'));
        if (timeDecimal < 6.0 || timeDecimal > 20.0) {
          throw new CustomError('Approved time must be between 6:00 AM and 8:00 PM', 400);
        }
      }

      const updateData: UpdateTimeCorrectionRequest = {
        approved_time: status === 'approved' ? approved_time : undefined,
        status,
        approved_by: req.user.userId,
        approval_comments
      };

      const result = await timeCorrectionService.updateTimeCorrectionRequest(id, updateData);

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
   * Get time correction request by ID
   */
  async getTimeCorrectionRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const result = await timeCorrectionService.getTimeCorrectionRequest(id);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      // Check if user can access this time correction request
      const timeCorrectionRequest = result.data!;
      if (req.user.role !== 'hr' && req.user.role !== 'department_head' && timeCorrectionRequest.user_id !== req.user.userId) {
        throw new CustomError('Forbidden: You can only view your own time correction requests', 403);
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
   * Get time correction requests for current user
   */
  async getMyTimeCorrectionRequests(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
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

      const result = await timeCorrectionService.getTimeCorrectionRequestsByUser(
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
   * Get all time correction requests (HR and Department Head only)
   */
  async getAllTimeCorrectionRequests(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can view all time correction requests', 403);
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

      const result = await timeCorrectionService.getAllTimeCorrectionRequests(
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
   * Get pending time correction requests (HR and Department Head only)
   */
  async getPendingTimeCorrectionRequests(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can view pending time correction requests', 403);
      }

      const result = await timeCorrectionService.getPendingTimeCorrectionRequests();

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
   * Approve time correction request
   */
  async approveTimeCorrectionRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { id } = req.params;
      const { approved_time, approval_comments } = req.body;

      if (!id) {
        throw new CustomError('Time correction request ID is required', 400);
      }

      if (!approved_time) {
        throw new CustomError('Approved time must be provided', 400);
      }

      const result = await timeCorrectionService.approveTimeCorrectionRequest(
        id,
        req.user.userId,
        approved_time,
        approval_comments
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
   * Deny time correction request
   */
  async denyTimeCorrectionRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { id } = req.params;
      const { approval_comments } = req.body;

      if (!id) {
        throw new CustomError('Time correction request ID is required', 400);
      }

      const result = await timeCorrectionService.denyTimeCorrectionRequest(
        id,
        req.user.userId,
        approval_comments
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
export const timeCorrectionController = new TimeCorrectionController();
