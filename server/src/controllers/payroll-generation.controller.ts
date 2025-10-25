/**
 * Payroll Generation Controller
 * 
 * This controller handles payroll generation endpoints for the HR Management System.
 */

import { Request, Response } from 'express';
import { payrollGenerationService } from '../services/payroll-generation.service';
import { payrollPeriodService } from '../services/payroll-period.service';
import { payrollRecordService } from '../services/payroll-record.service';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';

export class PayrollGenerationController {
  /**
   * Generate payroll for a period
   */
  async generatePayroll(req: Request, res: Response): Promise<void> {
    try {
      const result = await payrollGenerationService.generatePayroll(req.body);
      
      if (result.success) {
        res.status(201).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in generatePayroll controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll generation status
   */
  async getPayrollGenerationStatus(req: Request, res: Response): Promise<void> {
    try {
      const { periodId } = req.params;
      const result = await payrollPeriodService.getPayrollPeriodById(periodId);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(404).json(result);
      }
    } catch (error) {
      console.error('Error in getPayrollGenerationStatus controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll records for a period
   */
  async getPayrollRecordsForPeriod(req: Request, res: Response): Promise<void> {
    try {
      const { periodId } = req.params;
      const result = await payrollRecordService.getPayrollRecordsByPeriod(periodId);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Error in getPayrollRecordsForPeriod controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Approve payroll period (Department Head)
   */
  async approvePayrollPeriodDepartment(req: Request, res: Response): Promise<void> {
    try {
      const { periodId } = req.params;
      const { approved_by, notes } = req.body;

      // Update payroll period status
      const periodResult = await payrollPeriodService.updatePayrollPeriod(periodId, {
        status: 'hr_review'
      });

      if (!periodResult.success) {
        res.status(400).json(periodResult);
        return;
      }

      // Update all payroll records in the period to department approved
      const recordsResult = await payrollRecordService.getPayrollRecordsByPeriod(periodId);
      
      if (recordsResult.success && recordsResult.data) {
        for (const record of recordsResult.data) {
          await payrollRecordService.updatePayrollRecord(record.id, {
            status: 'approved_by_department',
            department_head_approved_at: new Date()
          });
        }
      }

      res.status(200).json({
        success: true,
        message: 'Payroll period approved by department head',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in approvePayrollPeriodDepartment controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Approve payroll period (HR)
   */
  async approvePayrollPeriodHR(req: Request, res: Response): Promise<void> {
    try {
      const { periodId } = req.params;
      const { approved_by, notes } = req.body;

      // Update payroll period status
      const periodResult = await payrollPeriodService.updatePayrollPeriod(periodId, {
        status: 'approved'
      });

      if (!periodResult.success) {
        res.status(400).json(periodResult);
        return;
      }

      // Update all payroll records in the period to HR approved
      const recordsResult = await payrollRecordService.getPayrollRecordsByPeriod(periodId);
      
      if (recordsResult.success && recordsResult.data) {
        for (const record of recordsResult.data) {
          await payrollRecordService.updatePayrollRecord(record.id, {
            status: 'approved_by_hr',
            hr_approved_at: new Date()
          });
        }
      }

      res.status(200).json({
        success: true,
        message: 'Payroll period approved by HR',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in approvePayrollPeriodHR controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Distribute payroll
   */
  async distributePayroll(req: Request, res: Response): Promise<void> {
    try {
      const { periodId } = req.params;
      const { distributed_by, notes } = req.body;

      // Update payroll period status
      const periodResult = await payrollPeriodService.updatePayrollPeriod(periodId, {
        status: 'distributed',
        completed_at: new Date()
      });

      if (!periodResult.success) {
        res.status(400).json(periodResult);
        return;
      }

      // Update all payroll records in the period to distributed
      const recordsResult = await payrollRecordService.getPayrollRecordsByPeriod(periodId);
      
      if (recordsResult.success && recordsResult.data) {
        for (const record of recordsResult.data) {
          await payrollRecordService.updatePayrollRecord(record.id, {
            status: 'distributed',
            distributed_at: new Date()
          });
        }
      }

      res.status(200).json({
        success: true,
        message: 'Payroll distributed successfully',
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in distributePayroll controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }
}

// Export controller instance
export const payrollGenerationController = new PayrollGenerationController();
