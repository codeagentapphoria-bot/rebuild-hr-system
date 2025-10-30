/**
 * Payroll Record Service
 * 
 * This service handles payroll record management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  PayrollRecord, 
  CreatePayrollRecordRequest, 
  UpdatePayrollRecordRequest,
  PayrollRecordResponse,
  PayrollRecordsResponse
} from '../types/payroll';
import { CustomError } from '../utils/errors';

export class PayrollRecordService {
  /**
   * Create payroll record
   */
  async createPayrollRecord(data: CreatePayrollRecordRequest): Promise<PayrollRecordResponse> {
    try {
      const {
        payroll_period_id,
        user_id,
        employee_name,
        employee_id_number,
        department_name,
        monthly_salary,
        total_worked_hours,
        total_overtime_hours,
        total_hours,
        gross_pay,
        total_benefits,
        total_deductions,
        net_pay,
        department_head_id
      } = data;

      // Validate input
      if (!payroll_period_id || !user_id || !employee_name || !employee_id_number || 
          !department_name || !monthly_salary || !total_hours || !gross_pay || !net_pay) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate payroll period exists
      const payrollPeriod = await query(
        'SELECT id FROM payroll_periods WHERE id = $1',
        [payroll_period_id]
      );

      if (payrollPeriod.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll period not found',
          timestamp: new Date().toISOString()
        };
      }

      // Validate user exists
      const user = await query(
        'SELECT id FROM users WHERE id = $1',
        [user_id]
      );

      if (user.rows.length === 0) {
        return {
          success: false,
          message: 'User not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if payroll record already exists for this user and period
      const existingRecord = await query(
        'SELECT id FROM payroll_records WHERE payroll_period_id = $1 AND user_id = $2',
        [payroll_period_id, user_id]
      );

      if (existingRecord.rows.length > 0) {
        return {
          success: false,
          message: 'Payroll record already exists for this user and period',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new payroll record
      const result = await query(
        `INSERT INTO payroll_records (
          payroll_period_id, user_id, employee_name, employee_id_number, department_name,
          monthly_salary, total_worked_hours, total_overtime_hours, total_hours,
          gross_pay, total_benefits, total_deductions, net_pay, status,
          department_head_id, department_head_approved_at, hr_approved_at, distributed_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *`,
        [
          payroll_period_id, user_id, employee_name, employee_id_number, department_name,
          monthly_salary, total_worked_hours || 0, total_overtime_hours || 0, total_hours,
          gross_pay, total_benefits || 0, total_deductions || 0, net_pay,
          'pending', // status (default to pending when created)
          department_head_id || null,
          null, // department_head_approved_at (will be set when approved by department head)
          null, // hr_approved_at (will be set when approved by HR)
          null  // distributed_at (will be set when distributed)
        ]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll record created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createPayrollRecord:', error);
      return {
        success: false,
        message: 'Failed to create payroll record',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll record by ID
   */
  async getPayrollRecordById(id: string): Promise<PayrollRecordResponse> {
    try {
      const result = await query(
        `SELECT pr.*, pp.period_name, u.full_name as employee_name, 
                dh.full_name as department_head_name
         FROM payroll_records pr
         LEFT JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
         LEFT JOIN users u ON pr.user_id = u.id
         LEFT JOIN users dh ON pr.department_head_id = dh.id
         WHERE pr.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll record not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll record retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollRecordById:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll record',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll records by period
   */
  async getPayrollRecordsByPeriod(payroll_period_id: string): Promise<PayrollRecordsResponse> {
    try {
      const result = await query(
        `SELECT pr.*, pp.period_name, u.full_name as employee_name,
                dh.full_name as department_head_name
         FROM payroll_records pr
         LEFT JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
         LEFT JOIN users u ON pr.user_id = u.id
         LEFT JOIN users dh ON pr.department_head_id = dh.id
         WHERE pr.payroll_period_id = $1
         ORDER BY pr.employee_name`,
        [payroll_period_id]
      );

      return {
        success: true,
        data: result.rows,
        message: 'Payroll records retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollRecordsByPeriod:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll records',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll records by user
   */
  async getPayrollRecordsByUser(user_id: string): Promise<PayrollRecordsResponse> {
    try {
      const result = await query(
        `SELECT pr.*, pp.period_name, u.full_name as employee_name,
                dh.full_name as department_head_name
         FROM payroll_records pr
         LEFT JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
         LEFT JOIN users u ON pr.user_id = u.id
         LEFT JOIN users dh ON pr.department_head_id = dh.id
         WHERE pr.user_id = $1
           AND (
             pp.status IN ('distributed', 'completed')
             OR pr.status = 'distributed'
           )
         ORDER BY pp.start_date DESC`,
        [user_id]
      );

      return {
        success: true,
        data: result.rows,
        message: 'Payroll records retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollRecordsByUser:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll records',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll records by status
   */
  async getPayrollRecordsByStatus(status: string): Promise<PayrollRecordsResponse> {
    try {
      const result = await query(
        `SELECT pr.*, pp.period_name, u.full_name as employee_name,
                dh.full_name as department_head_name
         FROM payroll_records pr
         LEFT JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
         LEFT JOIN users u ON pr.user_id = u.id
         LEFT JOIN users dh ON pr.department_head_id = dh.id
         WHERE pr.status = $1
         ORDER BY pp.start_date DESC`,
        [status]
      );

      return {
        success: true,
        data: result.rows,
        message: 'Payroll records retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollRecordsByStatus:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll records',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update payroll record
   */
  async updatePayrollRecord(id: string, data: UpdatePayrollRecordRequest): Promise<PayrollRecordResponse> {
    try {
      const {
        total_worked_hours,
        total_overtime_hours,
        total_hours,
        gross_pay,
        total_benefits,
        total_deductions,
        net_pay,
        status,
        department_head_id,
        department_head_approved_at,
        hr_approved_at,
        distributed_at
      } = data;

      // Get current payroll record
      const currentRecord = await query(
        'SELECT * FROM payroll_records WHERE id = $1',
        [id]
      );

      if (currentRecord.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll record not found',
          timestamp: new Date().toISOString()
        };
      }

      // Build update query
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramIndex = 1;

      if (total_worked_hours !== undefined) {
        updateFields.push(`total_worked_hours = $${paramIndex++}`);
        updateValues.push(total_worked_hours);
      }
      if (total_overtime_hours !== undefined) {
        updateFields.push(`total_overtime_hours = $${paramIndex++}`);
        updateValues.push(total_overtime_hours);
      }
      if (total_hours !== undefined) {
        updateFields.push(`total_hours = $${paramIndex++}`);
        updateValues.push(total_hours);
      }
      if (gross_pay !== undefined) {
        updateFields.push(`gross_pay = $${paramIndex++}`);
        updateValues.push(gross_pay);
      }
      if (total_benefits !== undefined) {
        updateFields.push(`total_benefits = $${paramIndex++}`);
        updateValues.push(total_benefits);
      }
      if (total_deductions !== undefined) {
        updateFields.push(`total_deductions = $${paramIndex++}`);
        updateValues.push(total_deductions);
      }
      if (net_pay !== undefined) {
        updateFields.push(`net_pay = $${paramIndex++}`);
        updateValues.push(net_pay);
      }
      if (status !== undefined) {
        updateFields.push(`status = $${paramIndex++}`);
        updateValues.push(status);
      }
      if (department_head_id !== undefined) {
        updateFields.push(`department_head_id = $${paramIndex++}`);
        updateValues.push(department_head_id);
      }
      if (department_head_approved_at !== undefined) {
        updateFields.push(`department_head_approved_at = $${paramIndex++}`);
        updateValues.push(department_head_approved_at);
      }
      if (hr_approved_at !== undefined) {
        updateFields.push(`hr_approved_at = $${paramIndex++}`);
        updateValues.push(hr_approved_at);
      }
      if (distributed_at !== undefined) {
        updateFields.push(`distributed_at = $${paramIndex++}`);
        updateValues.push(distributed_at);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE payroll_records 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll record updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updatePayrollRecord:', error);
      return {
        success: false,
        message: 'Failed to update payroll record',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete payroll record
   */
  async deletePayrollRecord(id: string): Promise<PayrollRecordResponse> {
    try {
      // Check if payroll record exists
      const existingRecord = await query(
        'SELECT id FROM payroll_records WHERE id = $1',
        [id]
      );

      if (existingRecord.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll record not found',
          timestamp: new Date().toISOString()
        };
      }

      // Delete related payroll benefits and deductions first
      await query('DELETE FROM payroll_benefits WHERE payroll_record_id = $1', [id]);
      await query('DELETE FROM payroll_deductions WHERE payroll_record_id = $1', [id]);

      // Delete payroll record
      await query('DELETE FROM payroll_records WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Payroll record deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deletePayrollRecord:', error);
      return {
        success: false,
        message: 'Failed to delete payroll record',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Approve payroll record by department head
   */
  async approveByDepartmentHead(
    recordId: string,
    departmentHeadId: string
  ): Promise<PayrollRecordResponse> {
    try {
      // Check if payroll record exists
      const existingRecord = await query(
        'SELECT * FROM payroll_records WHERE id = $1',
        [recordId]
      );

      if (existingRecord.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll record not found',
          timestamp: new Date().toISOString()
        };
      }

      const record = existingRecord.rows[0];

      // Check if record is in pending status
      if (record.status !== 'pending') {
        return {
          success: false,
          message: 'Payroll record is not in pending status',
          timestamp: new Date().toISOString()
        };
      }

      // Update payroll record with department head approval
      const result = await query(
        `UPDATE payroll_records 
         SET 
           status = 'approved_by_department',
           department_head_id = $1,
           department_head_approved_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [departmentHeadId, recordId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll record approved by department head successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in approveByDepartmentHead:', error);
      return {
        success: false,
        message: 'Failed to approve payroll record by department head',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Approve payroll record by HR
   */
  async approveByHR(
    recordId: string,
    hrId: string
  ): Promise<PayrollRecordResponse> {
    try {
      // Check if payroll record exists
      const existingRecord = await query(
        'SELECT * FROM payroll_records WHERE id = $1',
        [recordId]
      );

      if (existingRecord.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll record not found',
          timestamp: new Date().toISOString()
        };
      }

      const record = existingRecord.rows[0];

      // Check if record is approved by department head
      if (record.status !== 'approved_by_department') {
        return {
          success: false,
          message: 'Payroll record must be approved by department head first',
          timestamp: new Date().toISOString()
        };
      }

      // Update payroll record with HR approval
      const result = await query(
        `UPDATE payroll_records 
         SET 
           status = 'approved_by_hr',
           hr_approved_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [recordId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll record approved by HR successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in approveByHR:', error);
      return {
        success: false,
        message: 'Failed to approve payroll record by HR',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Mark payroll record as distributed
   */
  async markAsDistributed(
    recordId: string,
    distributedBy?: string
  ): Promise<PayrollRecordResponse> {
    try {
      // Check if payroll record exists
      const existingRecord = await query(
        'SELECT * FROM payroll_records WHERE id = $1',
        [recordId]
      );

      if (existingRecord.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll record not found',
          timestamp: new Date().toISOString()
        };
      }

      const record = existingRecord.rows[0];

      // Check if record is approved by HR
      if (record.status !== 'approved_by_hr') {
        return {
          success: false,
          message: 'Payroll record must be approved by HR first',
          timestamp: new Date().toISOString()
        };
      }

      // Update payroll record with distribution timestamp
      const result = await query(
        `UPDATE payroll_records 
         SET 
           status = 'distributed',
           distributed_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [recordId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll record marked as distributed successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in markAsDistributed:', error);
      return {
        success: false,
        message: 'Failed to mark payroll record as distributed',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all payroll records
   */
  async getAllPayrollRecords(): Promise<PayrollRecordsResponse> {
    try {
      const result = await query(`
        SELECT 
          pr.*,
          u.full_name as employee_name,
          u.employee_id as employee_id_number,
          d.name as department_name,
          pp.period_name,
          pp.start_date,
          pp.end_date
        FROM payroll_records pr
        JOIN users u ON pr.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN payroll_periods pp ON pr.payroll_period_id = pp.id
        ORDER BY pr.created_at DESC
      `);

      return {
        success: true,
        data: result.rows,
        message: 'All payroll records retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllPayrollRecords:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll records',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const payrollRecordService = new PayrollRecordService();
