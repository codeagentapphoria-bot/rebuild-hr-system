/**
 * Payroll Generation Controller
 * 
 * This controller handles payroll generation endpoints for the HR Management System.
 */

import { Request, Response, NextFunction } from 'express';
import { query } from '../config/database/connection';
import { payrollGenerationService } from '../services/payroll-generation.service';
import { payrollPeriodService } from '../services/payroll-period.service';
import { payrollRecordService } from '../services/payroll-record.service';
import { jwtAuthMiddleware } from '../middleware/auth/jwt-auth.middleware';
import { notificationService } from '../services/notification.service';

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
   * Manually trigger payroll generation (for testing)
   */
  async triggerPayrollGeneration(req: Request, res: Response): Promise<void> {
    try {
      const { payrollSchedulerService } = await import('../services/payroll-scheduler.service');
      
      // Trigger manual generation
      await payrollSchedulerService.triggerManualGeneration();
      
      res.status(200).json({
        success: true,
        message: 'Payroll generation triggered successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error in triggerPayrollGeneration controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get payroll scheduler status
   */
  async getSchedulerStatus(req: Request, res: Response): Promise<void> {
    try {
      const { payrollSchedulerService } = await import('../services/payroll-scheduler.service');
      
      const status = payrollSchedulerService.getStatus();
      
      res.status(200).json({
        success: true,
        data: status,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error in getSchedulerStatus controller:', error);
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

      // Notify HR users that department heads have approved and period is ready for HR review
      try {
        const periodName = (periodResult as any)?.data?.period_name || '';
        await notificationService.notifyHRUsers(
          'Payroll Approved by Department Head',
          periodName
            ? `Department payroll for ${periodName} has been approved and is ready for HR review`
            : 'Department payroll has been approved and is ready for HR review',
          'payroll',
          { action_url: '/hr/payroll', action_text: 'Review Payroll' }
        );
      } catch (e) {
        console.error('Failed to notify HR about department approval:', e);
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
   * Reprocess payroll for a period
   */
  async reprocessPayrollPeriod(req: Request, res: Response): Promise<void> {
    try {
      const { periodId } = req.params;

      if (!periodId) {
        res.status(400).json({
          success: false,
          message: 'Period ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Check if period exists
      const periodResult = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [periodId]
      );

      if (periodResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const period = periodResult.rows[0];

      // Check if period can be reprocessed (processing, department_review, or hr_review status)
      if (!['processing', 'department_review', 'hr_review'].includes(period.status)) {
        res.status(400).json({
          success: false,
          message: 'Payroll period can only be reprocessed when status is processing, department_review, or hr_review',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Get existing payroll records to restore deduction balances
      const existingRecordsResult = await query(
        'SELECT id FROM payroll_records WHERE payroll_period_id = $1',
        [periodId]
      );

      // Restore deduction balances before deleting records
      if (existingRecordsResult.rows.length > 0) {
        await this.restoreDeductionBalances(existingRecordsResult.rows.map((r: any) => r.id));
      }

      // Delete existing payroll records for this period
      await query(
        'DELETE FROM payroll_records WHERE payroll_period_id = $1',
        [periodId]
      );

      // Regenerate payroll for the period
      const result = await payrollGenerationService.regeneratePayrollForPeriod(periodId, (req as any).user?.userId || 'system');

      if (result.success) {
        // Ensure period status is reset for department review after regeneration
        await query(
          'UPDATE payroll_periods SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          ['department_review', periodId]
        );

        // Notify department heads that payroll has been reprocessed
        try {
          const periodName = period.period_name || '';
          await notificationService.notifyDepartmentHeads(
            'Payroll Reprocessed',
            periodName
              ? `Payroll for ${periodName} has been reprocessed. Please review again.`
              : 'Payroll has been reprocessed. Please review again.',
            'payroll',
            { action_url: '/dept-head/payroll', action_text: 'Review Payroll' }
          );
        } catch (e) {
          console.error('Failed to notify department heads after reprocess:', e);
        }

        res.status(200).json({
          success: true,
          message: 'Payroll reprocessed successfully',
          data: result.data,
          timestamp: new Date().toISOString()
        });
      } else {
        res.status(400).json({
          success: false,
          message: result.message || 'Failed to reprocess payroll',
          timestamp: new Date().toISOString()
        });
      }

    } catch (error) {
      console.error('Error in reprocessPayrollPeriod controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Send payroll for department review
   */
  async sendPayrollForReview(req: Request, res: Response): Promise<void> {
    try {
      const { periodId } = req.params;

      if (!periodId) {
        res.status(400).json({
          success: false,
          message: 'Period ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Check if period exists
      const periodResult = await query('SELECT * FROM payroll_periods WHERE id = $1', [periodId]);
      if (periodResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const period = periodResult.rows[0];
      // Allow submitting for review when the period is in draft or processing
      if (!['draft', 'processing'].includes(period.status)) {
        res.status(400).json({
          success: false,
          message: 'Payroll period must be in draft or processing status to send for review',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Update payroll period status to department_review
      const updateResult = await query(
        'UPDATE payroll_periods SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        ['department_review', periodId]
      );

      if (updateResult.rows.length === 0) {
        res.status(500).json({
          success: false,
          message: 'Failed to update payroll period status',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Notify department heads that payroll is ready for department review
      try {
        const periodName = period.period_name || '';
        await notificationService.notifyDepartmentHeads(
          'Payroll Ready for Review',
          periodName
            ? `Payroll for ${periodName} is ready for department review`
            : 'Payroll is ready for department review',
          'payroll',
          { action_url: '/dept-head/payroll', action_text: 'Review Payroll' }
        );
      } catch (e) {
        console.error('Failed to notify department heads for review:', e);
      }

      res.status(200).json({
        success: true,
        message: 'Payroll sent for department review successfully',
        data: updateResult.rows[0],
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in sendPayrollForReview controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get department approval status for a payroll period
   */
  async getDepartmentApprovalStatus(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { periodId } = req.params;

      if (!periodId) {
        res.status(400).json({
          success: false,
          message: 'Period ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Get all departments with breakdowns for approvals and HR review requests
      const departmentsResult = await query(`
        SELECT 
          COALESCE(d.name, pr.department_name, 'Unknown Department') AS department_name,
          u.department_id,
          COUNT(pr.id) AS total_employees,
          COUNT(CASE WHEN pr.status = 'approved_by_department' THEN 1 END) AS approved_employees,
          COUNT(CASE WHEN pr.status = 'hr_review_requested' THEN 1 END) AS hr_review_requested_employees,
          COUNT(CASE WHEN pr.status NOT IN ('approved_by_department', 'hr_review_requested') THEN 1 END) AS pending_employees,
          CASE 
            WHEN COUNT(pr.id) = COUNT(CASE WHEN pr.status = 'approved_by_department' THEN 1 END) 
            THEN true 
            ELSE false 
          END AS is_approved
        FROM payroll_records pr
        JOIN users u ON pr.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE pr.payroll_period_id = $1
        GROUP BY u.department_id, d.name, pr.department_name
        ORDER BY d.name NULLS LAST, pr.department_name
      `, [periodId]);

      const departments = departmentsResult.rows;
      const allApproved = departments.every((dept: any) => dept.is_approved);
      const totalDepartments = departments.length;
      const approvedDepartments = departments.filter((dept: any) => dept.is_approved).length;
      const pendingDepartments = totalDepartments - approvedDepartments;
      const hrReviewRequestedDepartments = departments.filter((dept: any) => Number(dept.hr_review_requested_employees || 0) > 0).length;
      const hrReviewRequestedEmployees = departments.reduce((sum: number, dept: any) => sum + Number(dept.hr_review_requested_employees || 0), 0);

      res.status(200).json({
        success: true,
        data: {
          departments,
          allApproved,
          totalDepartments,
          approvedDepartments,
          pendingDepartments,
          hrReviewRequestedDepartments,
          hrReviewRequestedEmployees
        },
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in getDepartmentApprovalStatus controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * HR approves payroll period (final approval)
   */
  async approvePayrollPeriod(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { periodId } = req.params;
      const userId = req.user?.userId;

      if (!periodId) {
        res.status(400).json({
          success: false,
          message: 'Period ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'User ID not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Check if period exists and is in hr_review status
      const periodResult = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [periodId]
      );

      if (periodResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const period = periodResult.rows[0];
      if (period.status !== 'hr_review') {
        res.status(400).json({
          success: false,
          message: 'Payroll period must be in hr_review status to approve',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Check if all departments have approved their payroll
      const departmentsResult = await query(`
        SELECT 
          pr.department_name,
          COUNT(pr.id) as total_employees,
          COUNT(CASE WHEN pr.status = 'approved_by_department' THEN 1 END) as approved_employees
        FROM payroll_records pr
        WHERE pr.payroll_period_id = $1
        GROUP BY pr.department_name
      `, [periodId]);

      const departments = departmentsResult.rows;
      const allApproved = departments.every((dept: any) => 
        parseInt(dept.total_employees) === parseInt(dept.approved_employees)
      );

      if (!allApproved) {
        const pendingDepartments = departments
          .filter((dept: any) => parseInt(dept.total_employees) !== parseInt(dept.approved_employees))
          .map((dept: any) => dept.department_name);
        
        res.status(400).json({
          success: false,
          message: `Cannot approve payroll. The following departments have not approved: ${pendingDepartments.join(', ')}`,
          data: {
            pendingDepartments,
            departments
          },
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Update payroll period status to approved
      const updatePeriodResult = await query(
        'UPDATE payroll_periods SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        ['approved', periodId]
      );

      // Update all payroll records to approved_by_hr
      const updateRecordsResult = await query(`
        UPDATE payroll_records 
        SET status = 'approved_by_hr', 
            hr_approved_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE payroll_period_id = $1
        RETURNING *
      `, [periodId]);

      res.status(200).json({
        success: true,
        message: 'Payroll period approved by HR successfully',
        data: {
          period: updatePeriodResult.rows[0],
          approved_records: updateRecordsResult.rows.length
        },
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in approvePayrollPeriod controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Distribute payroll to employees
   */
  async distributePayroll(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { periodId } = req.params;
      const userId = req.user?.userId;

      if (!periodId) {
        res.status(400).json({
          success: false,
          message: 'Period ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'User ID not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Check if period exists and is approved
      const periodResult = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [periodId]
      );

      if (periodResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const period = periodResult.rows[0];
      if (period.status !== 'approved') {
        res.status(400).json({
          success: false,
          message: 'Payroll period must be approved to distribute',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Update payroll period status to distributed
      const updatePeriodResult = await query(
        'UPDATE payroll_periods SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        ['distributed', periodId]
      );

      // Update all payroll records to distributed
      const updateRecordsResult = await query(`
        UPDATE payroll_records 
        SET status = 'distributed', 
            distributed_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE payroll_period_id = $1
        RETURNING *
      `, [periodId]);

      // Notify all employees in this period about distribution
      try {
        await notificationService.notifyEmployeesOfPayrollDistribution(periodId, period.period_name || '');
      } catch (e) {
        console.error('Failed to notify employees of payroll distribution:', e);
      }

      res.status(200).json({
        success: true,
        message: 'Payroll distributed to employees successfully',
        data: {
          period: updatePeriodResult.rows[0],
          distributed_records: updateRecordsResult.rows.length
        },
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

  /**
   * Complete payroll period (final step)
   */
  async completePayrollPeriod(req: any, res: Response, next: NextFunction): Promise<void> {
    try {
      const { periodId } = req.params;
      const userId = req.user?.userId;

      if (!periodId) {
        res.status(400).json({
          success: false,
          message: 'Period ID is required',
          timestamp: new Date().toISOString()
        });
        return;
      }

      if (!userId) {
        res.status(401).json({
          success: false,
          message: 'User ID not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Check if period exists and is distributed
      const periodResult = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [periodId]
      );

      if (periodResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        });
        return;
      }

      const period = periodResult.rows[0];
      if (period.status !== 'distributed') {
        res.status(400).json({
          success: false,
          message: 'Payroll period must be distributed to complete',
          timestamp: new Date().toISOString()
        });
        return;
      }

      // Update payroll period status to completed
      const updateResult = await query(
        'UPDATE payroll_periods SET status = $1, completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        ['completed', periodId]
      );

      res.status(200).json({
        success: true,
        message: 'Payroll period completed successfully',
        data: updateResult.rows[0],
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('Error in completePayrollPeriod controller:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Restore deduction balances by reversing previous payments
   */
  private async restoreDeductionBalances(payrollRecordIds: string[]): Promise<void> {
    try {
      for (const recordId of payrollRecordIds) {
        // Get deduction payments for this payroll record
        const paymentsResult = await query(
          `SELECT dp.*, ed.remaining_balance as current_balance
           FROM deduction_payments dp
           JOIN employee_deductions ed ON dp.employee_deduction_id = ed.id
           WHERE dp.payroll_period_id = (
             SELECT payroll_period_id FROM payroll_records WHERE id = $1
           )`,
          [recordId]
        );

        // Restore each deduction balance
        for (const payment of paymentsResult.rows) {
          const restoredBalance = Number(payment.current_balance) + Number(payment.payment_amount);
          
          await query(
            'UPDATE employee_deductions SET remaining_balance = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [restoredBalance, payment.employee_deduction_id]
          );

          console.log(`Restored deduction balance: +${payment.payment_amount}, New balance: ${restoredBalance}`);
        }

        // Delete deduction payments for this period
        await query(
          'DELETE FROM deduction_payments WHERE payroll_period_id = (SELECT payroll_period_id FROM payroll_records WHERE id = $1)',
          [recordId]
        );
      }
    } catch (error) {
      console.error('Error restoring deduction balances:', error);
    }
  }
}

// Export controller instance
export const payrollGenerationController = new PayrollGenerationController();
