/**
 * Benefit Type Controller
 * 
 * This controller handles HTTP requests for benefit type management operations.
 */

import { Request, Response, NextFunction } from 'express';
import { benefitTypeService } from '../services/benefit-type.service';
import { CreateBenefitTypeRequest, UpdateBenefitTypeRequest } from '../types/benefits';
import { CustomError } from '../utils/errors';

export class BenefitTypeController {
  /**
   * Create benefit type
   */
  async createBenefitType(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const data: CreateBenefitTypeRequest = {
        ...req.body,
        created_by: req.user?.userId
      };
      
      const result = await benefitTypeService.createBenefitType(data);
      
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
   * Get benefit type by ID
   */
  async getBenefitTypeById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await benefitTypeService.getBenefitTypeById(id);
      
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
   * Get all benefit types
   */
  async getAllBenefitTypes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await benefitTypeService.getAllBenefitTypes();
      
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
   * Get active benefit types
   */
  async getActiveBenefitTypes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await benefitTypeService.getActiveBenefitTypes();
      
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
   * Update benefit type
   */
  async updateBenefitType(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data: UpdateBenefitTypeRequest = req.body;
      
      const result = await benefitTypeService.updateBenefitType(id, data);
      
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
   * Delete benefit type
   */
  async deleteBenefitType(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      
      const result = await benefitTypeService.deleteBenefitType(id);
      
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
export const benefitTypeController = new BenefitTypeController();
