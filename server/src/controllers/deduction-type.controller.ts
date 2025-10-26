/**
 * Deduction Type Controller
 * 
 * This controller handles HTTP requests for deduction type management operations.
 */

import { Request, Response, NextFunction } from 'express';
import { deductionTypeService } from '../services/deduction-type.service';
import { CreateDeductionTypeRequest, UpdateDeductionTypeRequest } from '../types/deductions';
import { CustomError } from '../utils/errors';

export class DeductionTypeController {
  /**
   * Create deduction type
   */
  async createDeductionType(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const data: CreateDeductionTypeRequest = {
        ...req.body,
        created_by: req.user?.userId
      };
      
      const result = await deductionTypeService.createDeductionType(data);
      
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
   * Get deduction type by ID
   */
  async getDeductionTypeById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await deductionTypeService.getDeductionTypeById(id);
      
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
   * Get all deduction types
   */
  async getAllDeductionTypes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await deductionTypeService.getAllDeductionTypes();
      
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
   * Get active deduction types
   */
  async getActiveDeductionTypes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await deductionTypeService.getActiveDeductionTypes();
      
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
   * Update deduction type
   */
  async updateDeductionType(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data: UpdateDeductionTypeRequest = req.body;
      
      const result = await deductionTypeService.updateDeductionType(id, data);
      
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
   * Delete deduction type
   */
  async deleteDeductionType(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await deductionTypeService.deleteDeductionType(id);
      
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
export const deductionTypeController = new DeductionTypeController();
