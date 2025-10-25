/**
 * Deduction Category Controller
 * 
 * This controller handles HTTP requests for deduction category management operations.
 */

import { Request, Response, NextFunction } from 'express';
import { deductionCategoryService } from '../services/deduction-category.service';
import { CreateDeductionCategoryRequest, UpdateDeductionCategoryRequest } from '../types/deductions';
import { CustomError } from '../utils/errors';

export class DeductionCategoryController {
  /**
   * Create deduction category
   */
  async createDeductionCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data: CreateDeductionCategoryRequest = req.body;
      
      const result = await deductionCategoryService.createDeductionCategory(data);
      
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
   * Get deduction category by ID
   */
  async getDeductionCategoryById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await deductionCategoryService.getDeductionCategoryById(id);
      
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
   * Get all deduction categories
   */
  async getAllDeductionCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await deductionCategoryService.getAllDeductionCategories();
      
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
   * Update deduction category
   */
  async updateDeductionCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data: UpdateDeductionCategoryRequest = req.body;
      
      const result = await deductionCategoryService.updateDeductionCategory(id, data);
      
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
   * Delete deduction category
   */
  async deleteDeductionCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await deductionCategoryService.deleteDeductionCategory(id);
      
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
export const deductionCategoryController = new DeductionCategoryController();
