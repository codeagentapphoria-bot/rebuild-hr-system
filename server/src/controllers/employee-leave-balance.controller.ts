/**
 * Employee Leave Balance Controller
 * 
 * This controller handles HTTP requests for employee leave balance management.
 */

import { Request, Response, NextFunction } from 'express';
import { employeeLeaveBalanceService } from '../services/employee-leave-balance.service';
import { AuthMiddlewareRequest } from '../types/auth';
import { CustomError } from '../utils/errors';
import { CreateEmployeeLeaveBalanceRequest, UpdateEmployeeLeaveBalanceRequest } from '../types/leave';

export class EmployeeLeaveBalanceController {
  /**
   * Create employee leave balance
   */
  async createEmployeeLeaveBalance(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can create employee leave balances', 403);
      }

      const { user_id, leave_type_id, remaining_days, is_unlimited, year } = req.body;

      // Validate input
      if (!user_id || !leave_type_id || !year) {
        throw new CustomError('Missing required fields: user_id, leave_type_id, year', 400);
      }

      // Validate year
      const yearNum = parseInt(year);
      if (isNaN(yearNum) || yearNum < 2020 || yearNum > 2030) {
        throw new CustomError('Invalid year', 400);
      }

      // Validate leave balance rules
      if (is_unlimited !== undefined && !is_unlimited && remaining_days !== undefined && remaining_days < 0) {
        throw new CustomError('Remaining days cannot be negative', 400);
      }

      const createData: CreateEmployeeLeaveBalanceRequest = {
        user_id,
        leave_type_id,
        remaining_days,
        is_unlimited: is_unlimited || false,
        year: yearNum
      };

      const result = await employeeLeaveBalanceService.createEmployeeLeaveBalance(createData);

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
   * Get employee leave balance by ID
   */
  async getEmployeeLeaveBalanceById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const result = await employeeLeaveBalanceService.getEmployeeLeaveBalanceById(id);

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
   * Get leave balances for current user
   */
  async getMyLeaveBalances(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new CustomError('Authentication required', 401);
      }

      const { year } = req.query;

      // Validate year
      let yearNum: number | undefined;
      if (year) {
        yearNum = parseInt(year as string);
        if (isNaN(yearNum) || yearNum < 2020 || yearNum > 2030) {
          throw new CustomError('Invalid year', 400);
        }
      }

      const result = await employeeLeaveBalanceService.getLeaveBalancesByUser(
        req.user.userId,
        yearNum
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
   * Get leave balances for a specific user (HR and Department Head only)
   */
  async getLeaveBalancesByUser(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || (req.user.role !== 'hr' && req.user.role !== 'department_head')) {
        throw new CustomError('Forbidden: Only HR and Department Heads can view user leave balances', 403);
      }

      const { user_id } = req.params;
      const { year } = req.query;

      // Validate year
      let yearNum: number | undefined;
      if (year) {
        yearNum = parseInt(year as string);
        if (isNaN(yearNum) || yearNum < 2020 || yearNum > 2030) {
          throw new CustomError('Invalid year', 400);
        }
      }

      const result = await employeeLeaveBalanceService.getLeaveBalancesByUser(
        user_id,
        yearNum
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
   * Get all employee leave balances (HR only)
   */
  async getAllEmployeeLeaveBalances(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can view all employee leave balances', 403);
      }

      const { year } = req.query;

      // Validate year
      let yearNum: number | undefined;
      if (year) {
        yearNum = parseInt(year as string);
        if (isNaN(yearNum) || yearNum < 2020 || yearNum > 2030) {
          throw new CustomError('Invalid year', 400);
        }
      }

      const result = await employeeLeaveBalanceService.getAllEmployeeLeaveBalances(yearNum);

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
   * Update employee leave balance
   */
  async updateEmployeeLeaveBalance(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can update employee leave balances', 403);
      }

      const { id } = req.params;
      const { remaining_days, is_unlimited } = req.body;

      // Validate leave balance rules
      if (is_unlimited !== undefined && !is_unlimited && remaining_days !== undefined && remaining_days < 0) {
        throw new CustomError('Remaining days cannot be negative', 400);
      }

      const updateData: UpdateEmployeeLeaveBalanceRequest = {
        remaining_days,
        is_unlimited
      };

      const result = await employeeLeaveBalanceService.updateEmployeeLeaveBalance(id, updateData);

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
   * Initialize leave balances for a new employee
   */
  async initializeLeaveBalancesForEmployee(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can initialize employee leave balances', 403);
      }

      const { user_id, year } = req.body;

      // Validate input
      if (!user_id || !year) {
        throw new CustomError('Missing required fields: user_id, year', 400);
      }

      // Validate year
      const yearNum = parseInt(year);
      if (isNaN(yearNum) || yearNum < 2020 || yearNum > 2030) {
        throw new CustomError('Invalid year', 400);
      }

      const result = await employeeLeaveBalanceService.initializeLeaveBalancesForEmployee(user_id, yearNum);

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
   * Soft delete employee leave balance
   */
  async softDeleteEmployeeLeaveBalance(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can delete leave balances', 403);
      }

      const { id } = req.params;
      const { deletion_reason } = req.body;

      if (!id) {
        throw new CustomError('Leave balance ID is required', 400);
      }

      const result = await employeeLeaveBalanceService.softDeleteEmployeeLeaveBalance(
        id,
        req.user.userId,
        deletion_reason
      );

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
   * Hard delete employee leave balance
   */
  async hardDeleteEmployeeLeaveBalance(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can permanently delete leave balances', 403);
      }

      const { id } = req.params;

      if (!id) {
        throw new CustomError('Leave balance ID is required', 400);
      }

      const result = await employeeLeaveBalanceService.hardDeleteEmployeeLeaveBalance(
        id,
        req.user.userId
      );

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
   * Reactivate employee leave balance
   */
  async reactivateEmployeeLeaveBalance(req: AuthMiddlewareRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'hr') {
        throw new CustomError('Forbidden: Only HR can reactivate leave balances', 403);
      }

      const { id } = req.params;

      if (!id) {
        throw new CustomError('Leave balance ID is required', 400);
      }

      const result = await employeeLeaveBalanceService.reactivateEmployeeLeaveBalance(
        id,
        req.user.userId
      );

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
}

// Export singleton instance
export const employeeLeaveBalanceController = new EmployeeLeaveBalanceController();
