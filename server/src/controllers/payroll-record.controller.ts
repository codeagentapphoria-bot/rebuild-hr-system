/**
 * Payroll Record Controller
 * 
 * This controller handles payroll record management endpoints for the HR Management System.
 */

import { Request, Response } from 'express';
import { payrollRecordService } from '../services/payroll-record.service';
import { payrollPDFService } from '../services/payroll-pdf.service';
import { payrollBenefitService } from '../services/payroll-benefit.service';
import { payrollDeductionService } from '../services/payroll-deduction.service';
import { validatePayrollRecord } from '../middleware/validation/payroll-validation.middleware';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';
import { query } from '../config/database/connection';

export class PayrollRecordController {
  /**
   * Create payroll record
   */
  async createPayrollRecord(req: Request, res: Response): Promise<void> {
    try {
      const result = await payrollRecordService.createPayrollRecord(req.body);
      
      if (result.success) {
        res.status(201).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in createPayrollRecord controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll record by ID
   */
  async getPayrollRecordById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const result = await payrollRecordService.getPayrollRecordById(id);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(404).json(result);
      }
    } catch (error) {
      console.error('Error in getPayrollRecordById controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Download paystub PDF for a payroll record with RBAC checks
   */
  async downloadPaystubPDF(req: any, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.userId;
      const role = req.user?.role;

      // Basic existence check
      const recordRes = await query(
        `SELECT pr.user_id, u.department_id
         FROM payroll_records pr
         JOIN users u ON pr.user_id = u.id
         WHERE pr.id = $1`,
        [id]
      );

      if (recordRes.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Payroll record not found', timestamp: new Date().toISOString() });
        return;
      }

      const recordUserId = recordRes.rows[0].user_id;
      const recordDeptId = recordRes.rows[0].department_id;

      if (role === 'employee') {
        if (recordUserId !== userId) {
          res.status(403).json({ success: false, message: 'Access denied', timestamp: new Date().toISOString() });
          return;
        }
      } else if (role === 'department_head') {
        const meRes = await query('SELECT department_id FROM users WHERE id = $1', [userId]);
        const myDeptId = meRes.rows[0]?.department_id;
        if (!myDeptId || myDeptId !== recordDeptId) {
          res.status(403).json({ success: false, message: 'Access denied', timestamp: new Date().toISOString() });
          return;
        }
      }

      const pdfResult = await payrollPDFService.generatePaystubPDF(id);
      if (!pdfResult.success || !pdfResult.filePath) {
        res.status(404).json({ success: false, message: pdfResult.message || 'Failed to generate paystub PDF', timestamp: new Date().toISOString() });
        return;
      }

      res.download(pdfResult.filePath);
    } catch (error) {
      console.error('Error in downloadPaystubPDF controller:', error);
      res.status(500).json({ success: false, message: 'Internal server error', timestamp: new Date().toISOString() });
    }
  }

  /**
   * Get payroll records by period
   */
  async getPayrollRecordsByPeriod(req: Request, res: Response): Promise<void> {
    try {
      const { periodId } = req.params;
      const result = await payrollRecordService.getPayrollRecordsByPeriod(periodId);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Error in getPayrollRecordsByPeriod controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll records by user
   */
  async getPayrollRecordsByUser(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const result = await payrollRecordService.getPayrollRecordsByUser(userId);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Error in getPayrollRecordsByUser controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll records by status
   */
  async getPayrollRecordsByStatus(req: Request, res: Response): Promise<void> {
    try {
      const { status } = req.params;
      const result = await payrollRecordService.getPayrollRecordsByStatus(status);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Error in getPayrollRecordsByStatus controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get all payroll records with optional filtering
   */
  async getAllPayrollRecords(req: Request, res: Response): Promise<void> {
    try {
      const { period_id, user_id, status } = req.query;
      
      let result;
      if (period_id) {
        result = await payrollRecordService.getPayrollRecordsByPeriod(period_id as string);
      } else if (user_id) {
        result = await payrollRecordService.getPayrollRecordsByUser(user_id as string);
      } else if (status) {
        result = await payrollRecordService.getPayrollRecordsByStatus(status as string);
      } else {
        result = await payrollRecordService.getAllPayrollRecords();
      }
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      console.error('Error in getAllPayrollRecords controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Update payroll record
   */
  async updatePayrollRecord(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const result = await payrollRecordService.updatePayrollRecord(id, req.body);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in updatePayrollRecord controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Delete payroll record
   */
  async deletePayrollRecord(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const result = await payrollRecordService.deletePayrollRecord(id);
      
      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in deletePayrollRecord controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Approve payroll record by department head
   */
  async approveByDepartmentHead(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { department_head_id } = req.body;

      if (!id) {
        res.status(400).json({
          success: false,
          message: 'Payroll record ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (!department_head_id) {
        res.status(400).json({
          success: false,
          message: 'Department head ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await payrollRecordService.approveByDepartmentHead(id, department_head_id);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in approveByDepartmentHead controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Approve payroll record by HR
   */
  async approveByHR(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { hr_id } = req.body;

      if (!id) {
        res.status(400).json({
          success: false,
          message: 'Payroll record ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (!hr_id) {
        res.status(400).json({
          success: false,
          message: 'HR ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await payrollRecordService.approveByHR(id, hr_id);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in approveByHR controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Mark payroll record as distributed
   */
  async markAsDistributed(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { distributed_by } = req.body;

      if (!id) {
        res.status(400).json({
          success: false,
          message: 'Payroll record ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const result = await payrollRecordService.markAsDistributed(id, distributed_by);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      console.error('Error in markAsDistributed controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll benefits for a specific record
   */
  async getPayrollBenefits(req: Request, res: Response): Promise<void> {
    try {
      const { recordId } = req.params;
      const userId = (req as any).user?.userId;
      const userRole = (req as any).user?.role;

      // For employees, verify the record belongs to them
      if (userRole === 'employee') {
        const recordCheck = await query(
          'SELECT user_id FROM payroll_records WHERE id = $1',
          [recordId]
        );
        
        if (recordCheck.rows.length === 0 || recordCheck.rows[0].user_id !== userId) {
          res.status(403).json({
            success: false,
            message: 'Access denied. You can only access your own payroll records.',
            timestamp: new Date().toISOString()
          });
          return;
        }
      }

      const result = await payrollBenefitService.getPayrollBenefitsByRecord(recordId);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      console.error('Error in getPayrollBenefits:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll deductions for a specific record
   */
  async getPayrollDeductions(req: Request, res: Response): Promise<void> {
    try {
      const { recordId } = req.params;
      const userId = (req as any).user?.userId;
      const userRole = (req as any).user?.role;

      // For employees, verify the record belongs to them
      if (userRole === 'employee') {
        const recordCheck = await query(
          'SELECT user_id FROM payroll_records WHERE id = $1',
          [recordId]
        );
        
        if (recordCheck.rows.length === 0 || recordCheck.rows[0].user_id !== userId) {
          res.status(403).json({
            success: false,
            message: 'Access denied. You can only access your own payroll records.',
            timestamp: new Date().toISOString()
          });
          return;
        }
      }

      const result = await payrollDeductionService.getPayrollDeductionsByRecord(recordId);

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error: any) {
      console.error('Error in getPayrollDeductions:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get leave summary for a specific payroll record
   * Returns total leave days within the payroll period and a simple breakdown by leave type name
   */
  async getPayrollLeaveSummary(req: Request, res: Response): Promise<void> {
    try {
      const { recordId } = req.params;

      // Find record with user and period
      const recordResult = await query(
        `SELECT pr.user_id, pp.start_date, pp.end_date
         FROM payroll_records pr
         JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
         WHERE pr.id = $1`,
        [recordId]
      );

      if (recordResult.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Payroll record not found', timestamp: new Date().toISOString() });
        return;
      }

      const { user_id, start_date, end_date } = recordResult.rows[0];

      // Count leave days from attendance records flagged as on_leave within the period
      const totalResult = await query(
        `SELECT COUNT(*)::int AS total_leave_days
         FROM attendance_records
         WHERE user_id = $1 AND date BETWEEN $2 AND $3 AND status = 'on_leave'`,
        [user_id, start_date, end_date]
      );

      const breakdownResult = await query(
        `SELECT COALESCE(leave_type_name, 'Leave') AS leave_type_name, COUNT(*)::int AS days
         FROM attendance_records
         WHERE user_id = $1 AND date BETWEEN $2 AND $3 AND status = 'on_leave'
         GROUP BY COALESCE(leave_type_name, 'Leave')
         ORDER BY leave_type_name`,
        [user_id, start_date, end_date]
      );

      res.status(200).json({
        success: true,
        message: 'Leave summary retrieved successfully',
        data: {
          total_leave_days: totalResult.rows[0]?.total_leave_days || 0,
          breakdown: breakdownResult.rows || []
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error in getPayrollLeaveSummary:', error);
      res.status(500).json({ success: false, message: 'Internal server error', timestamp: new Date().toISOString() });
    }
  }
}

// Export controller instance
export const payrollRecordController = new PayrollRecordController();
