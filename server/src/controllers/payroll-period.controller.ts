/**
 * Payroll Period Controller
 * 
 * This controller handles payroll period management endpoints for the HR Management System.
 */

import { Request, Response } from 'express';
import { payrollPeriodService } from '../services/payroll-period.service';
import { validatePayrollPeriod } from '../middleware/validation/payroll-validation.middleware';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

export class PayrollPeriodController {
  /**
   * Create payroll period
   */
  async createPayrollPeriod(req: Request, res: Response): Promise<void> {
    try {
      const result = await payrollPeriodService.createPayrollPeriod(req.body);
      
      if (result.success) {
        res.status(201).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in createPayrollPeriod controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll period by ID
   */
  async getPayrollPeriodById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const result = await payrollPeriodService.getPayrollPeriodById(id);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(404).json(result);
      }
    } catch (error) {
      console.error('Error in getPayrollPeriodById controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get all payroll periods
   */
  async getAllPayrollPeriods(req: Request, res: Response): Promise<void> {
    try {
      const result = await payrollPeriodService.getAllPayrollPeriods();
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Error in getAllPayrollPeriods controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll periods by status
   */
  async getPayrollPeriodsByStatus(req: Request, res: Response): Promise<void> {
    try {
      const { status } = req.params;
      const result = await payrollPeriodService.getPayrollPeriodsByStatus(status);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Error in getPayrollPeriodsByStatus controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Update payroll period
   */
  async updatePayrollPeriod(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const result = await payrollPeriodService.updatePayrollPeriod(id, req.body);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in updatePayrollPeriod controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Delete payroll period
   */
  async deletePayrollPeriod(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const result = await payrollPeriodService.deletePayrollPeriod(id);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in deletePayrollPeriod controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Update payroll period status
   */
  async updatePayrollPeriodStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status, updated_by } = req.body;

      if (!id) {
        res.status(400).json({
          success: false,
          message: 'Payroll period ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (!status) {
        res.status(400).json({
          success: false,
          message: 'Status is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await payrollPeriodService.updatePayrollPeriodStatus(id, status, updated_by);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in updatePayrollPeriodStatus controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Mark payroll period as generated
   */
  async markPayrollPeriodGenerated(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { generated_by } = req.body;

      if (!id) {
        res.status(400).json({
          success: false,
          message: 'Payroll period ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await payrollPeriodService.markPayrollPeriodGenerated(id, generated_by);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in markPayrollPeriodGenerated controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Mark payroll period as completed
   */
  async markPayrollPeriodCompleted(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { completed_by } = req.body;

      if (!id) {
        res.status(400).json({
          success: false,
          message: 'Payroll period ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await payrollPeriodService.markPayrollPeriodCompleted(id, completed_by);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in markPayrollPeriodCompleted controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }
}

// Export controller instance
export const payrollPeriodController = new PayrollPeriodController();
