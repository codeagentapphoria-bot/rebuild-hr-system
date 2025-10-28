/**
 * Employee Benefit Controller
 * 
 * This controller handles HTTP requests for employee benefit management operations.
 */

import { Request, Response, NextFunction } from 'express';
import { employeeBenefitService } from '../services/employee-benefit.service';
import { CreateEmployeeBenefitRequest, UpdateEmployeeBenefitRequest } from '../types/benefits';
import { CustomError } from '../utils/errors';

export class EmployeeBenefitController {
  /**
   * Create employee benefit
   */
  async createEmployeeBenefit(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const data: CreateEmployeeBenefitRequest = {
        ...req.body,
        assigned_by: req.user?.userId
      };
      
      const result = await employeeBenefitService.createEmployeeBenefit(data);
      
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
   * Get employee benefit by ID
   */
  async getEmployeeBenefitById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await employeeBenefitService.getEmployeeBenefitById(id);
      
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
   * Get employee benefits by user ID
   */
  async getEmployeeBenefitsByUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      
      const result = await employeeBenefitService.getEmployeeBenefitsByUser(userId);
      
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
   * Get all employee benefits
   */
  async getAllEmployeeBenefits(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await employeeBenefitService.getAllEmployeeBenefits();
      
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
   * Update employee benefit
   */
  async updateEmployeeBenefit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data: UpdateEmployeeBenefitRequest = req.body;
      
      const result = await employeeBenefitService.updateEmployeeBenefit(id, data);
      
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
   * Remove employee benefit
   */
  async removeEmployeeBenefit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { removed_by, removal_reason } = req.body;
      
      const result = await employeeBenefitService.removeEmployeeBenefit(id, removed_by, removal_reason);
      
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
   * Initialize employee benefits for a new employee
   */
  async initializeEmployeeBenefitsForEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      const { assigned_by } = req.body;
      
      const result = await employeeBenefitService.initializeEmployeeBenefitsForEmployee(userId, assigned_by);
      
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
   * Initialize employee benefits for all active employees
   */
  async initializeEmployeeBenefitsForAllEmployees(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const assigned_by = req.user?.userId;
      if (!assigned_by) {
        throw new CustomError('Assigned by user is required', 400);
      }

      const result = await employeeBenefitService.initializeEmployeeBenefitsForAllEmployees(assigned_by);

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
   * Activate employee benefit
   */
  async activateEmployeeBenefit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { activated_by } = req.body;

      if (!id) {
        throw new CustomError('Employee benefit ID is required', 400);
      }

      if (!activated_by) {
        throw new CustomError('Activated by user ID is required', 400);
      }

      const result = await employeeBenefitService.activateEmployeeBenefit(id, activated_by);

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
   * Deactivate employee benefit
   */
  async deactivateEmployeeBenefit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { deactivated_by, removal_reason } = req.body;

      if (!id) {
        throw new CustomError('Employee benefit ID is required', 400);
      }

      if (!deactivated_by) {
        throw new CustomError('Deactivated by user ID is required', 400);
      }

      const result = await employeeBenefitService.deactivateEmployeeBenefit(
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
   * Reactivate employee benefit
   */
  async reactivateEmployeeBenefit(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const reactivated_by = req.user?.userId;

      if (!id) {
        throw new CustomError('Employee benefit ID is required', 400);
      }

      if (!reactivated_by) {
        throw new CustomError('Reactivated by user ID is required', 400);
      }

      const result = await employeeBenefitService.reactivateEmployeeBenefit(
        id, 
        reactivated_by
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
   * Hard delete employee benefit
   */
  async hardDeleteEmployeeBenefit(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const deleted_by = req.user?.userId;

      if (!id) {
        throw new CustomError('Employee benefit ID is required', 400);
      }

      if (!deleted_by) {
        throw new CustomError('Deleted by user ID is required', 400);
      }

      const result = await employeeBenefitService.hardDeleteEmployeeBenefit(
        id, 
        deleted_by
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
export const employeeBenefitController = new EmployeeBenefitController();
