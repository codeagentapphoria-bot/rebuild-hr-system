/**
 * Leave Type Controller
 * 
 * This controller handles HTTP requests for leave type management.
 */

import { Request, Response, NextFunction } from 'express';
import { leaveTypeService } from '../services/leave-type.service';
import { AuthMiddlewareRequest } from '../types/auth';
import { CustomError } from '../utils/errors';
import { CreateLeaveTypeRequest, UpdateLeaveTypeRequest } from '../types/leave';

export class LeaveTypeController {
  /**
   * Create leave type
   */
  async createLeaveType(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can create leave types', 403);
      }

      const { name, description, is_unlimited, default_days, is_gender_specific, applicable_gender } = req.body;

      // Validate input
      if (!name || is_unlimited === undefined || is_gender_specific === undefined) {
        throw new CustomError('Missing required fields: name, is_unlimited, is_gender_specific', 400);
      }

      // Validate leave type rules
      if (!is_unlimited && (!default_days || default_days <= 0)) {
        throw new CustomError('Default days must be greater than 0 for limited leave types', 400);
      }

      if (is_gender_specific && !applicable_gender) {
        throw new CustomError('Applicable gender is required for gender-specific leave types', 400);
      }

      if (applicable_gender && !['male', 'female'].includes(applicable_gender)) {
        throw new CustomError('Applicable gender must be either male or female', 400);
      }

      const createData: CreateLeaveTypeRequest = {
        name,
        description,
        is_unlimited,
        default_days,
        is_gender_specific,
        applicable_gender,
        created_by: req.user.userId
      };

      const result = await leaveTypeService.createLeaveType(createData);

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
   * Get leave type by ID
   */
  async getLeaveTypeById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const result = await leaveTypeService.getLeaveTypeById(id);

      if (!result.success) {
        throw new CustomError(result.message, 404);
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
   * Get all leave types
   */
  async getAllLeaveTypes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await leaveTypeService.getAllLeaveTypes();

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
   * Get leave types by gender
   */
  async getLeaveTypesByGender(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { gender } = req.query;

      if (gender && !['male', 'female'].includes(gender as string)) {
        throw new CustomError('Gender must be either male or female', 400);
      }

      const result = await leaveTypeService.getLeaveTypesByGender(gender as 'male' | 'female');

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
   * Update leave type
   */
  async updateLeaveType(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can update leave types', 403);
      }

      const { id } = req.params;
      const { name, description, is_unlimited, default_days, is_gender_specific, applicable_gender } = req.body;

      // Validate leave type rules
      if (is_unlimited !== undefined && !is_unlimited && default_days !== undefined && default_days <= 0) {
        throw new CustomError('Default days must be greater than 0 for limited leave types', 400);
      }

      if (is_gender_specific !== undefined && is_gender_specific && applicable_gender !== undefined && !applicable_gender) {
        throw new CustomError('Applicable gender is required for gender-specific leave types', 400);
      }

      if (applicable_gender && !['male', 'female'].includes(applicable_gender)) {
        throw new CustomError('Applicable gender must be either male or female', 400);
      }

      const updateData: UpdateLeaveTypeRequest = {
        name,
        description,
        is_unlimited,
        default_days,
        is_gender_specific,
        applicable_gender
      };

      const result = await leaveTypeService.updateLeaveType(id, updateData);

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
   * Delete leave type
   */
  async deleteLeaveType(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can delete leave types', 403);
      }

      const { id } = req.params;

      const result = await leaveTypeService.deleteLeaveType(id);

      if (!result.success) {
        throw new CustomError(result.message, 400);
      }

      res.status(200).json({
        success: true,
        message: result.message,
        timestamp: result.timestamp,
      });
    } catch (error) {
      next(error);
    }
  }
}

// Export singleton instance
export const leaveTypeController = new LeaveTypeController();
