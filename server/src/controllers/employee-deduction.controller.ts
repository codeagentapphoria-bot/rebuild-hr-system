/**
 * Employee Deduction Controller
 * 
 * This controller handles HTTP requests for employee deduction management operations.
 */

import { Request, Response, NextFunction } from 'express';
import { employeeDeductionService } from '../services/employee-deduction.service';
import { CreateEmployeeDeductionRequest, UpdateEmployeeDeductionRequest } from '../types/deductions';
import { CustomError } from '../utils/errors';

export class EmployeeDeductionController {
  /**
   * Create employee deduction
   */
  async createEmployeeDeduction(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const data: CreateEmployeeDeductionRequest = {
        ...req.body,
        assigned_by: req.user?.userId
      };
      
      const result = await employeeDeductionService.createEmployeeDeduction(data);
      
      if (result.success) {
        res.status(201).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Bulk import employee deductions
   */
  async bulkImportEmployeeDeductions(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const assigned_by = req.user?.userId;
      const items = (req.body && (req.body.deductions || req.body.items || req.body)) || [];

      if (!Array.isArray(items) || items.length === 0) {
        throw new CustomError('Invalid request. Expected an array of deduction assignments.', 400);
      }

      const result = await (employeeDeductionService as any).bulkImportEmployeeDeductions?.(items, assigned_by);

      res.status(200).json({
        success: result?.success,
        message: result?.message,
        data: result?.data,
        errors: result?.errors,
        summary: {
          total: items.length,
          success: result?.data?.length || 0,
          failed: result?.errors?.length || 0
        },
        timestamp: result?.timestamp || new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee deduction by ID
   */
  async getEmployeeDeductionById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await employeeDeductionService.getEmployeeDeductionById(id);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(404).json(result);
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get employee deductions by user ID
   */
  async getEmployeeDeductionsByUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      
      const result = await employeeDeductionService.getEmployeeDeductionsByUser(userId);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all employee deductions
   */
  async getAllEmployeeDeductions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await employeeDeductionService.getAllEmployeeDeductions();
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update employee deduction
   */
  async updateEmployeeDeduction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data: UpdateEmployeeDeductionRequest = req.body;
      
      const result = await employeeDeductionService.updateEmployeeDeduction(id, data);
      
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
   * Remove employee deduction (soft delete)
   */
  async removeEmployeeDeduction(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { removal_reason } = req.body;
      const removed_by = req.user?.userId;
      
      const result = await employeeDeductionService.removeEmployeeDeduction(id, removed_by, removal_reason);
      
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
   * Hard delete employee deduction (permanent deletion)
   */
  async hardDeleteEmployeeDeduction(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const deleted_by = req.user?.userId;
      
      const result = await employeeDeductionService.hardDeleteEmployeeDeduction(id, deleted_by);
      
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
   * Reactivate employee deduction
   */
  async reactivateEmployeeDeduction(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const reactivated_by = req.user?.userId;
      
      const result = await employeeDeductionService.reactivateEmployeeDeduction(id, reactivated_by);
      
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
   * Record deduction payment
   */
  async recordDeductionPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { payment_amount, payroll_period_id } = req.body;
      
      const result = await employeeDeductionService.recordDeductionPayment(id, payment_amount, payroll_period_id);
      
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
   * Activate employee deduction
   */
  async activateEmployeeDeduction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { activated_by } = req.body;

      if (!id) {
        throw new CustomError('Employee deduction ID is required', 400);
      }

      if (!activated_by) {
        throw new CustomError('Activated by user ID is required', 400);
      }

      const result = await employeeDeductionService.activateEmployeeDeduction(id, activated_by);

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
   * Deactivate employee deduction
   */
  async deactivateEmployeeDeduction(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { deactivated_by, removal_reason } = req.body;

      if (!id) {
        throw new CustomError('Employee deduction ID is required', 400);
      }

      if (!deactivated_by) {
        throw new CustomError('Deactivated by user ID is required', 400);
      }

      const result = await employeeDeductionService.deactivateEmployeeDeduction(
        id, 
        deactivated_by, 
        removal_reason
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
   * Record payment for employee deduction
   */
  async recordPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { payment_amount, payment_date } = req.body;

      if (!id) {
        throw new CustomError('Employee deduction ID is required', 400);
      }

      if (!payment_amount || payment_amount <= 0) {
        throw new CustomError('Payment amount must be greater than 0', 400);
      }

      if (!payment_date) {
        throw new CustomError('Payment date is required', 400);
      }

      const result = await employeeDeductionService.recordPayment(id, payment_amount, payment_date);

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
export const employeeDeductionController = new EmployeeDeductionController();
