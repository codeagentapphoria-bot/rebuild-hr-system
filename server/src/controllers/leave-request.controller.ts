/**
 * Leave Request Controller
 * 
 * This controller handles HTTP requests for leave request management.
 */

import { Request, Response, NextFunction } from 'express';
import { leaveRequestService } from '../services/leave-request.service';
import { AuthMiddlewareRequest } from '../types/auth';
import { CustomError } from '../utils/errors';
import { CreateLeaveRequestRequest, UpdateLeaveRequestRequest } from '../types/leave';

export class LeaveRequestController {
  /**
   * Create leave request
   */
  async createLeaveRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { leave_type_id, start_date, end_date, reason } = req.body;

      // Validate input
      if (!leave_type_id || !start_date || !end_date || !reason) {
        throw new CustomError('Missing required fields: leave_type_id, start_date, end_date, reason', 400);
      }

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(start_date) || !dateRegex.test(end_date)) {
        throw new CustomError('Dates must be in YYYY-MM-DD format', 400);
      }

      // Validate date range
      const startDate = new Date(start_date);
      const endDate = new Date(end_date);

      if (startDate > endDate) {
        throw new CustomError('Start date cannot be after end date', 400);
      }

      // Date validation is handled by the service layer with proper leave type logic

      const createData: CreateLeaveRequestRequest = {
        user_id: req.user.userId,
        leave_type_id,
        start_date,
        end_date,
        reason
      };

      const result = await leaveRequestService.createLeaveRequest(createData);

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
   * Update leave request (approval/denial)
   */
  async updateLeaveRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can approve leave requests', 403);
      }

      const { id } = req.params;
      const { status, comments } = req.body;

      // Validate input
      if (!status) {
        throw new CustomError('Status is required', 400);
      }

      if (!['approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr'].includes(status)) {
        throw new CustomError('Invalid status', 400);
      }

      // Check permissions based on status
      if ((status === 'approved_department_head' || status === 'denied_department_head') && req.user.role !== 'department_head') {
        throw new CustomError('Forbidden: Only Department Heads can approve/deny at department level', 403);
      }

      if ((status === 'approved_hr' || status === 'denied_hr') && req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can approve/deny at HR level', 403);
      }

      const updateData: UpdateLeaveRequestRequest = {
        status,
        approved_by: req.user.userId,
        comments
      };

      const result = await leaveRequestService.updateLeaveRequest(id, updateData);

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
   * Get leave request by ID
   */
  async getLeaveRequestById(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const result = await leaveRequestService.getLeaveRequestById(id);

      if (!result.success) {
        throw new CustomError(result.message, 404);
      }

      // Check if user can access this leave request
      const leaveRequest = result.data!;
      if (req.user.role !== 'hr' && req.user.role !== 'department_head' && leaveRequest.user_id !== req.user.userId) {
        throw new CustomError('Forbidden: You can only view your own leave requests', 403);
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
   * Get leave requests for current user
   */
  async getMyLeaveRequests(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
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

      const result = await leaveRequestService.getLeaveRequestsByUser(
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
   * Get all leave requests (HR and Department Head only)
   */
  async getAllLeaveRequests(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can view all leave requests', 403);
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

      const result = await leaveRequestService.getAllLeaveRequests(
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
   * Get pending leave requests
   */
  async getPendingLeaveRequests(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can view pending leave requests', 403);
      }

      const result = await leaveRequestService.getPendingLeaveRequests();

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
   * Approve leave request by department head
   */
  async approveByDepartmentHead(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { id } = req.params;
      const { comments } = req.body;

      if (!id) {
        throw new CustomError('Leave request ID is required', 400);
      }

      const result = await leaveRequestService.approveByDepartmentHead(
        id,
        req.user.userId,
        comments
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
   * Approve leave request by HR
   */
  async approveByHR(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('HR Approval Request:', {
        userId: req.user?.userId,
        userRole: req.user?.role,
        requestId: req.params.id,
        body: req.body
      });

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { id } = req.params;
      const { comments } = req.body;

      if (!id) {
        throw new CustomError('Leave request ID is required', 400);
      }

      console.log('Calling leaveRequestService.approveByHR with:', { id, approvedBy: req.user.userId, comments });

      const result = await leaveRequestService.approveByHR(
        id,
        req.user.userId,
        comments
      );

      console.log('HR Approval Result:', result);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('HR Approval Error:', error);
      next(error);
    }
  }

  /**
   * Deny leave request by department head
   */
  async denyByDepartmentHead(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { id } = req.params;
      const { comments } = req.body;

      if (!id) {
        throw new CustomError('Leave request ID is required', 400);
      }

      const result = await leaveRequestService.denyByDepartmentHead(
        id,
        req.user.userId,
        comments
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
   * Deny leave request by HR
   */
  async denyByHR(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('HR Denial Request:', {
        userId: req.user?.userId,
        userRole: req.user?.role,
        requestId: req.params.id,
        body: req.body
      });

      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { id } = req.params;
      const { comments } = req.body;

      if (!id) {
        throw new CustomError('Leave request ID is required', 400);
      }

      console.log('Calling leaveRequestService.denyByHR with:', { id, deniedBy: req.user.userId, comments });

      const result = await leaveRequestService.denyByHR(
        id,
        req.user.userId,
        comments
      );

      console.log('HR Denial Result:', result);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('HR Denial Error:', error);
      next(error);
    }
  }

  /**
   * Cancel leave request (employee self-service)
   */
  async cancelLeaveRequest(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { id } = req.params;

      if (!id) {
        throw new CustomError('Leave request ID is required', 400);
      }

      const result = await leaveRequestService.cancelLeaveRequest(
        id,
        req.user.userId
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
export const leaveRequestController = new LeaveRequestController();
