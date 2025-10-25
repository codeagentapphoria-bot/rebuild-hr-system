/**
 * Payroll Period Service
 * 
 * This service handles payroll period management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  PayrollPeriod, 
  CreatePayrollPeriodRequest, 
  UpdatePayrollPeriodRequest,
  PayrollPeriodResponse,
  PayrollPeriodsResponse
} from '../types/payroll';
import { CustomError } from '../utils/errors';

export class PayrollPeriodService {
  /**
   * Create payroll period
   */
  async createPayrollPeriod(data: CreatePayrollPeriodRequest): Promise<PayrollPeriodResponse> {
    try {
      const { period_name, start_date, end_date, total_working_days, total_working_hours, created_by } = data;

      // Validate input
      if (!period_name || !start_date || !end_date || !total_working_days || !total_working_hours || !created_by) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate payroll period rules
      if (total_working_days <= 0) {
        return {
          success: false,
          message: 'Total working days must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (total_working_hours <= 0) {
        return {
          success: false,
          message: 'Total working hours must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (new Date(end_date) < new Date(start_date)) {
        return {
          success: false,
          message: 'End date cannot be earlier than start date',
          timestamp: new Date().toISOString()
        };
      }

      // Check if payroll period with same name already exists
      const existingPeriod = await query(
        'SELECT id FROM payroll_periods WHERE period_name = $1',
        [period_name]
      );

      if (existingPeriod.rows.length > 0) {
        return {
          success: false,
          message: 'Payroll period with this name already exists',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new payroll period
      const result = await query(
        `INSERT INTO payroll_periods (
          period_name, start_date, end_date, total_working_days, total_working_hours, 
          status, generated_at, completed_at, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          period_name, 
          start_date, 
          end_date, 
          total_working_days, 
          total_working_hours,
          'draft', // status (default to draft when created)
          null, // generated_at (will be set when payroll is generated)
          null, // completed_at (will be set when payroll is completed)
          created_by
        ]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll period created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createPayrollPeriod:', error);
      return {
        success: false,
        message: 'Failed to create payroll period',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll period by ID
   */
  async getPayrollPeriodById(id: string): Promise<PayrollPeriodResponse> {
    try {
      const result = await query(
        `SELECT pp.*, u.full_name as created_by_name
         FROM payroll_periods pp
         LEFT JOIN users u ON pp.created_by = u.id
         WHERE pp.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll period retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollPeriodById:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll period',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all payroll periods
   */
  async getAllPayrollPeriods(): Promise<PayrollPeriodsResponse> {
    try {
      const result = await query(
        `SELECT pp.*, u.full_name as created_by_name
         FROM payroll_periods pp
         LEFT JOIN users u ON pp.created_by = u.id
         ORDER BY pp.start_date DESC`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Payroll periods retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllPayrollPeriods:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll periods',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll periods by status
   */
  async getPayrollPeriodsByStatus(status: string): Promise<PayrollPeriodsResponse> {
    try {
      const result = await query(
        `SELECT pp.*, u.full_name as created_by_name
         FROM payroll_periods pp
         LEFT JOIN users u ON pp.created_by = u.id
         WHERE pp.status = $1
         ORDER BY pp.start_date DESC`,
        [status]
      );

      return {
        success: true,
        data: result.rows,
        message: 'Payroll periods retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollPeriodsByStatus:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll periods',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update payroll period
   */
  async updatePayrollPeriod(id: string, data: UpdatePayrollPeriodRequest): Promise<PayrollPeriodResponse> {
    try {
      const { period_name, start_date, end_date, total_working_days, total_working_hours, status, generated_at, completed_at } = data;

      // Get current payroll period
      const currentPeriod = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [id]
      );

      if (currentPeriod.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        };
      }

      // Validate payroll period rules
      if (total_working_days !== undefined && total_working_days <= 0) {
        return {
          success: false,
          message: 'Total working days must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (total_working_hours !== undefined && total_working_hours <= 0) {
        return {
          success: false,
          message: 'Total working hours must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (start_date && end_date && new Date(end_date) < new Date(start_date)) {
        return {
          success: false,
          message: 'End date cannot be earlier than start date',
          timestamp: new Date().toISOString()
        };
      }

      // Check if name already exists (if name is being updated)
      if (period_name && period_name !== currentPeriod.rows[0].period_name) {
        const existingPeriod = await query(
          'SELECT id FROM payroll_periods WHERE period_name = $1 AND id != $2',
          [period_name, id]
        );

        if (existingPeriod.rows.length > 0) {
          return {
            success: false,
            message: 'Payroll period with this name already exists',
            timestamp: new Date().toISOString()
          };
        }
      }

      // Build update query
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramIndex = 1;

      if (period_name !== undefined) {
        updateFields.push(`period_name = $${paramIndex++}`);
        updateValues.push(period_name);
      }
      if (start_date !== undefined) {
        updateFields.push(`start_date = $${paramIndex++}`);
        updateValues.push(start_date);
      }
      if (end_date !== undefined) {
        updateFields.push(`end_date = $${paramIndex++}`);
        updateValues.push(end_date);
      }
      if (total_working_days !== undefined) {
        updateFields.push(`total_working_days = $${paramIndex++}`);
        updateValues.push(total_working_days);
      }
      if (total_working_hours !== undefined) {
        updateFields.push(`total_working_hours = $${paramIndex++}`);
        updateValues.push(total_working_hours);
      }
      if (status !== undefined) {
        updateFields.push(`status = $${paramIndex++}`);
        updateValues.push(status);
      }
      if (generated_at !== undefined) {
        updateFields.push(`generated_at = $${paramIndex++}`);
        updateValues.push(generated_at);
      }
      if (completed_at !== undefined) {
        updateFields.push(`completed_at = $${paramIndex++}`);
        updateValues.push(completed_at);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE payroll_periods 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll period updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updatePayrollPeriod:', error);
      return {
        success: false,
        message: 'Failed to update payroll period',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete payroll period
   */
  async deletePayrollPeriod(id: string): Promise<PayrollPeriodResponse> {
    try {
      // Check if payroll period exists
      const existingPeriod = await query(
        'SELECT id FROM payroll_periods WHERE id = $1',
        [id]
      );

      if (existingPeriod.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if payroll period is being used in payroll records
      const payrollRecords = await query(
        'SELECT id FROM payroll_records WHERE payroll_period_id = $1',
        [id]
      );

      if (payrollRecords.rows.length > 0) {
        return {
          success: false,
          message: 'Cannot delete payroll period that is being used in payroll records',
          timestamp: new Date().toISOString()
        };
      }

      // Delete payroll period
      await query('DELETE FROM payroll_periods WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Payroll period deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deletePayrollPeriod:', error);
      return {
        success: false,
        message: 'Failed to delete payroll period',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update payroll period status
   */
  async updatePayrollPeriodStatus(
    periodId: string,
    status: 'draft' | 'processing' | 'department_review' | 'hr_review' | 'approved' | 'distributed' | 'completed',
    updatedBy?: string
  ): Promise<PayrollPeriodResponse> {
    try {
      // Check if payroll period exists
      const existingPeriod = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [periodId]
      );

      if (existingPeriod.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        };
      }

      // Update payroll period status
      const result = await query(
        `UPDATE payroll_periods 
         SET 
           status = $1,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [status, periodId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll period status updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updatePayrollPeriodStatus:', error);
      return {
        success: false,
        message: 'Failed to update payroll period status',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Mark payroll period as generated
   */
  async markPayrollPeriodGenerated(
    periodId: string,
    generatedBy?: string
  ): Promise<PayrollPeriodResponse> {
    try {
      // Check if payroll period exists
      const existingPeriod = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [periodId]
      );

      if (existingPeriod.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        };
      }

      // Update payroll period with generation timestamp
      const result = await query(
        `UPDATE payroll_periods 
         SET 
           status = 'processing',
           generated_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [periodId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll period marked as generated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in markPayrollPeriodGenerated:', error);
      return {
        success: false,
        message: 'Failed to mark payroll period as generated',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Mark payroll period as completed
   */
  async markPayrollPeriodCompleted(
    periodId: string,
    completedBy?: string
  ): Promise<PayrollPeriodResponse> {
    try {
      // Check if payroll period exists
      const existingPeriod = await query(
        'SELECT * FROM payroll_periods WHERE id = $1',
        [periodId]
      );

      if (existingPeriod.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        };
      }

      // Update payroll period with completion timestamp
      const result = await query(
        `UPDATE payroll_periods 
         SET 
           status = 'completed',
           completed_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [periodId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll period marked as completed successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in markPayrollPeriodCompleted:', error);
      return {
        success: false,
        message: 'Failed to mark payroll period as completed',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const payrollPeriodService = new PayrollPeriodService();
