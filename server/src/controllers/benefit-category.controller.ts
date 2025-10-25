/**
 * Benefit Category Controller
 * 
 * This controller handles HTTP requests for benefit category management operations.
 */

import { Request, Response, NextFunction } from 'express';
import { benefitCategoryService } from '../services/benefit-category.service';
import { CreateBenefitCategoryRequest, UpdateBenefitCategoryRequest } from '../types/benefits';
import { CustomError } from '../utils/errors';

export class BenefitCategoryController {
  /**
   * Create benefit category
   */
  async createBenefitCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data: CreateBenefitCategoryRequest = req.body;
      
      const result = await benefitCategoryService.createBenefitCategory(data);
      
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
   * Get benefit category by ID
   */
  async getBenefitCategoryById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await benefitCategoryService.getBenefitCategoryById(id);
      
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
   * Get all benefit categories
   */
  async getAllBenefitCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await benefitCategoryService.getAllBenefitCategories();
      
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
   * Update benefit category
   */
  async updateBenefitCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data: UpdateBenefitCategoryRequest = req.body;
      
      const result = await benefitCategoryService.updateBenefitCategory(id, data);
      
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
   * Delete benefit category
   */
  async deleteBenefitCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await benefitCategoryService.deleteBenefitCategory(id);
      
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
export const benefitCategoryController = new BenefitCategoryController();
