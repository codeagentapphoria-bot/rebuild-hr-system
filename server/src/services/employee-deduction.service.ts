/**
 * Employee Deduction Service
 * 
 * This service handles employee deduction management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  EmployeeDeduction, 
  CreateEmployeeDeductionRequest, 
  UpdateEmployeeDeductionRequest,
  EmployeeDeductionResponse,
  EmployeeDeductionsResponse
} from '../types/deductions';
import { CustomError } from '../utils/errors';

export class EmployeeDeductionService {
  /**
   * Create employee deduction
   */
  async createEmployeeDeduction(data: CreateEmployeeDeductionRequest): Promise<EmployeeDeductionResponse> {
    try {
      const { user_id, deduction_type_id, original_amount, remaining_balance, monthly_deduction, loan_start_date, loan_end_date, assigned_by } = data;

      // Validate input
      if (!user_id || !deduction_type_id || !original_amount || !remaining_balance || !monthly_deduction || !loan_start_date || !assigned_by) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate loan details
      if (original_amount <= 0) {
        return {
          success: false,
          message: 'Original amount must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (remaining_balance < 0) {
        return {
          success: false,
          message: 'Remaining balance cannot be negative',
          timestamp: new Date().toISOString()
        };
      }

      if (monthly_deduction <= 0) {
        return {
          success: false,
          message: 'Monthly deduction must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (remaining_balance > original_amount) {
        return {
          success: false,
          message: 'Remaining balance cannot be greater than original amount',
          timestamp: new Date().toISOString()
        };
      }

      // Check if user exists
      const userResult = await query(
        'SELECT id FROM users WHERE id = $1',
        [user_id]
      );

      if (userResult.rows.length === 0) {
        return {
          success: false,
          message: 'User not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if deduction type exists
      const deductionTypeResult = await query(
        'SELECT id FROM deduction_types WHERE id = $1',
        [deduction_type_id]
      );

      if (deductionTypeResult.rows.length === 0) {
        return {
          success: false,
          message: 'Deduction type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if employee deduction already exists
      const existingDeduction = await query(
        'SELECT id FROM employee_deductions WHERE user_id = $1 AND deduction_type_id = $2',
        [user_id, deduction_type_id]
      );

      if (existingDeduction.rows.length > 0) {
        return {
          success: false,
          message: 'Employee deduction already exists for this user and deduction type',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new employee deduction
      const result = await query(
        `INSERT INTO employee_deductions (
          user_id, deduction_type_id, original_amount, remaining_balance, monthly_deduction,
          is_active, loan_start_date, loan_end_date, last_payment_date, assigned_by, assigned_at,
          removed_by, removed_at, removal_reason
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP, $11, $12, $13)
        RETURNING *`,
        [
          user_id, 
          deduction_type_id, 
          original_amount, 
          remaining_balance, 
          monthly_deduction,
          true, // is_active (default to active when assigned)
          loan_start_date, 
          loan_end_date || null,
          null, // last_payment_date (will be set when payments are made)
          assigned_by,
          null, // removed_by (will be set when deduction is removed)
          null, // removed_at (will be set when deduction is removed)
          null  // removal_reason (will be set when deduction is removed)
        ]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee deduction created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createEmployeeDeduction:', error);
      return {
        success: false,
        message: 'Failed to create employee deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Bulk import employee deductions
   */
  async bulkImportEmployeeDeductions(
    items: any[],
    assigned_by: string
  ): Promise<{ success: boolean; data?: EmployeeDeduction[]; errors?: any[]; message: string; timestamp: string }>
  {
    const created: EmployeeDeduction[] = [];
    const errors: any[] = [];

    try {
      for (let index = 0; index < items.length; index++) {
        const raw = items[index];

        try {
          // Resolve user_id
          let userId = raw.user_id as string | undefined;
          if (!userId && raw.user_email) {
            const r = await query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [raw.user_email]);
            userId = r.rows[0]?.id;
          }
          if (!userId && raw.user_employee_id) {
            const r = await query('SELECT id FROM users WHERE employee_id = $1', [raw.user_employee_id]);
            userId = r.rows[0]?.id;
          }

          // Resolve deduction_type_id
          let deductionTypeId = raw.deduction_type_id as string | undefined;
          if (!deductionTypeId && raw.deduction_name) {
            const r = await query('SELECT id FROM deduction_types WHERE LOWER(name) = LOWER($1)', [raw.deduction_name]);
            deductionTypeId = r.rows[0]?.id;
          }

          const originalAmount = parseFloat(String(raw.original_amount));
          const monthlyDeduction = parseFloat(String(raw.monthly_deduction));
          const loanStartDate = String(raw.loan_start_date);
          const loanEndDate = raw.loan_end_date ? String(raw.loan_end_date) : undefined;
          const remainingBalance = raw.remaining_balance !== undefined && raw.remaining_balance !== null
            ? parseFloat(String(raw.remaining_balance))
            : originalAmount;

          if (!userId || !deductionTypeId || !originalAmount || !monthlyDeduction || !loanStartDate) {
            throw new Error('Missing required fields for row');
          }

          const createData: CreateEmployeeDeductionRequest = {
            user_id: userId,
            deduction_type_id: deductionTypeId,
            original_amount: originalAmount,
            remaining_balance: remainingBalance,
            monthly_deduction: monthlyDeduction,
            loan_start_date: loanStartDate,
            loan_end_date: loanEndDate,
            assigned_by
          } as any;

          const result = await this.createEmployeeDeduction(createData);
          if (result.success && result.data) {
            created.push(result.data);
          } else {
            errors.push({ index: index + 1, error: result.message });
          }
        } catch (e: any) {
          errors.push({ index: index + 1, error: e?.message || 'Unknown error' });
        }
      }

      return {
        success: errors.length === 0,
        data: created,
        errors,
        message: errors.length === 0 ? 'Bulk import completed successfully' : 'Bulk import completed with some errors',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error in bulkImportEmployeeDeductions:', error);
      return {
        success: false,
        message: 'Failed to bulk import employee deductions',
        errors,
        data: created,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get employee deduction by ID
   */
  async getEmployeeDeductionById(id: string): Promise<EmployeeDeductionResponse> {
    try {
      const result = await query(
        `SELECT ed.*, u.full_name, u.employee_id, d.name as department_name,
                dt.name as deduction_type_name, dt.description as deduction_type_description,
                dc.name as deduction_category_name,
                assigned_by_user.full_name as assigned_by_name,
                removed_by_user.full_name as removed_by_name
         FROM employee_deductions ed
         JOIN users u ON ed.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         JOIN deduction_types dt ON ed.deduction_type_id = dt.id
         LEFT JOIN deduction_categories dc ON dt.category_id = dc.id
         LEFT JOIN users assigned_by_user ON ed.assigned_by = assigned_by_user.id
         LEFT JOIN users removed_by_user ON ed.removed_by = removed_by_user.id
         WHERE ed.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Employee deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee deduction retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getEmployeeDeductionById:', error);
      return {
        success: false,
        message: 'Failed to retrieve employee deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get employee deductions for a specific user
   */
  async getEmployeeDeductionsByUser(user_id: string): Promise<EmployeeDeductionsResponse> {
    try {
      const result = await query(
        `SELECT ed.*, u.full_name, u.employee_id, d.name as department_name,
                dt.name as deduction_type_name, dt.description as deduction_type_description,
                dc.name as deduction_category_name,
                assigned_by_user.full_name as assigned_by_name,
                removed_by_user.full_name as removed_by_name
         FROM employee_deductions ed
         JOIN users u ON ed.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         JOIN deduction_types dt ON ed.deduction_type_id = dt.id
         LEFT JOIN deduction_categories dc ON dt.category_id = dc.id
         LEFT JOIN users assigned_by_user ON ed.assigned_by = assigned_by_user.id
         LEFT JOIN users removed_by_user ON ed.removed_by = removed_by_user.id
         WHERE ed.user_id = $1
         ORDER BY dt.name`,
        [user_id]
      );

      return {
        success: true,
        data: result.rows,
        message: 'Employee deductions retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getEmployeeDeductionsByUser:', error);
      return {
        success: false,
        message: 'Failed to retrieve employee deductions',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all employee deductions
   */
  async getAllEmployeeDeductions(): Promise<EmployeeDeductionsResponse> {
    try {
      const result = await query(
        `SELECT ed.*, u.full_name, u.employee_id, d.name as department_name,
                dt.name as deduction_type_name, dt.description as deduction_type_description,
                dc.name as deduction_category_name,
                assigned_by_user.full_name as assigned_by_name,
                removed_by_user.full_name as removed_by_name
         FROM employee_deductions ed
         JOIN users u ON ed.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         JOIN deduction_types dt ON ed.deduction_type_id = dt.id
         LEFT JOIN deduction_categories dc ON dt.category_id = dc.id
         LEFT JOIN users assigned_by_user ON ed.assigned_by = assigned_by_user.id
         LEFT JOIN users removed_by_user ON ed.removed_by = removed_by_user.id
         ORDER BY u.full_name, dt.name`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'All employee deductions retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllEmployeeDeductions:', error);
      return {
        success: false,
        message: 'Failed to retrieve employee deductions',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update employee deduction
   */
  async updateEmployeeDeduction(id: string, data: UpdateEmployeeDeductionRequest): Promise<EmployeeDeductionResponse> {
    try {
      const { original_amount, remaining_balance, monthly_deduction, loan_start_date, loan_end_date, last_payment_date, is_active, removed_by, removal_reason } = data;

      // Get current employee deduction
      const currentDeduction = await query(
        'SELECT * FROM employee_deductions WHERE id = $1',
        [id]
      );

      if (currentDeduction.rows.length === 0) {
        return {
          success: false,
          message: 'Employee deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      // Validate loan details
      if (original_amount !== undefined && original_amount <= 0) {
        return {
          success: false,
          message: 'Original amount must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (remaining_balance !== undefined && remaining_balance < 0) {
        return {
          success: false,
          message: 'Remaining balance cannot be negative',
          timestamp: new Date().toISOString()
        };
      }

      if (monthly_deduction !== undefined && monthly_deduction <= 0) {
        return {
          success: false,
          message: 'Monthly deduction must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (original_amount !== undefined && remaining_balance !== undefined && remaining_balance > original_amount) {
        return {
          success: false,
          message: 'Remaining balance cannot be greater than original amount',
          timestamp: new Date().toISOString()
        };
      }

      // Build update query
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramIndex = 1;

      if (original_amount !== undefined) {
        updateFields.push(`original_amount = $${paramIndex++}`);
        updateValues.push(original_amount);
      }
      if (remaining_balance !== undefined) {
        updateFields.push(`remaining_balance = $${paramIndex++}`);
        updateValues.push(remaining_balance);
      }
      if (monthly_deduction !== undefined) {
        updateFields.push(`monthly_deduction = $${paramIndex++}`);
        updateValues.push(monthly_deduction);
      }
      if (loan_start_date !== undefined) {
        updateFields.push(`loan_start_date = $${paramIndex++}`);
        updateValues.push(loan_start_date);
      }
      if (loan_end_date !== undefined) {
        updateFields.push(`loan_end_date = $${paramIndex++}`);
        updateValues.push(loan_end_date);
      }
      if (last_payment_date !== undefined) {
        updateFields.push(`last_payment_date = $${paramIndex++}`);
        updateValues.push(last_payment_date);
      }
      if (is_active !== undefined) {
        updateFields.push(`is_active = $${paramIndex++}`);
        updateValues.push(is_active);
      }
      if (removed_by !== undefined) {
        updateFields.push(`removed_by = $${paramIndex++}`);
        updateValues.push(removed_by);
        updateFields.push(`removed_at = CURRENT_TIMESTAMP`);
      }
      if (removal_reason !== undefined) {
        updateFields.push(`removal_reason = $${paramIndex++}`);
        updateValues.push(removal_reason);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE employee_deductions 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee deduction updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateEmployeeDeduction:', error);
      return {
        success: false,
        message: 'Failed to update employee deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Remove employee deduction
   */
  async removeEmployeeDeduction(id: string, removed_by: string, removal_reason?: string): Promise<EmployeeDeductionResponse> {
    try {
      const updateData: UpdateEmployeeDeductionRequest = {
        is_active: false,
        removed_by,
        removal_reason
      };

      return await this.updateEmployeeDeduction(id, updateData);

    } catch (error) {
      console.error('Error in removeEmployeeDeduction:', error);
      return {
        success: false,
        message: 'Failed to remove employee deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Record deduction payment
   */
  async recordDeductionPayment(employee_deduction_id: string, payment_amount: number, payroll_period_id?: string): Promise<EmployeeDeductionResponse> {
    try {
      // Get current employee deduction
      const currentDeduction = await query(
        'SELECT * FROM employee_deductions WHERE id = $1',
        [employee_deduction_id]
      );

      if (currentDeduction.rows.length === 0) {
        return {
          success: false,
          message: 'Employee deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      const deduction = currentDeduction.rows[0];
      const newRemainingBalance = deduction.remaining_balance - payment_amount;

      if (newRemainingBalance < 0) {
        return {
          success: false,
          message: 'Payment amount cannot be greater than remaining balance',
          timestamp: new Date().toISOString()
        };
      }

      // Update employee deduction
      const updateData: UpdateEmployeeDeductionRequest = {
        remaining_balance: newRemainingBalance,
        last_payment_date: new Date().toISOString().split('T')[0],
        is_active: newRemainingBalance > 0
      };

      return await this.updateEmployeeDeduction(employee_deduction_id, updateData);

    } catch (error) {
      console.error('Error in recordDeductionPayment:', error);
      return {
        success: false,
        message: 'Failed to record deduction payment',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Activate employee deduction
   */
  async activateEmployeeDeduction(
    deductionId: string,
    activatedBy: string
  ): Promise<EmployeeDeductionResponse> {
    try {
      // Check if deduction exists
      const existingDeduction = await query(
        'SELECT * FROM employee_deductions WHERE id = $1',
        [deductionId]
      );

      if (existingDeduction.rows.length === 0) {
        return {
          success: false,
          message: 'Employee deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      // Update deduction to active status
      const result = await query(
        `UPDATE employee_deductions 
         SET 
           is_active = true,
           assigned_by = $1,
           assigned_at = CURRENT_TIMESTAMP,
           removed_by = null,
           removed_at = null,
           removal_reason = null,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [activatedBy, deductionId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee deduction activated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in activateEmployeeDeduction:', error);
      return {
        success: false,
        message: 'Failed to activate employee deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Deactivate employee deduction
   */
  async deactivateEmployeeDeduction(
    deductionId: string,
    deactivatedBy: string,
    removalReason?: string
  ): Promise<EmployeeDeductionResponse> {
    try {
      // Check if deduction exists
      const existingDeduction = await query(
        'SELECT * FROM employee_deductions WHERE id = $1',
        [deductionId]
      );

      if (existingDeduction.rows.length === 0) {
        return {
          success: false,
          message: 'Employee deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      // Update deduction to inactive status
      const result = await query(
        `UPDATE employee_deductions 
         SET 
           is_active = false,
           removed_by = $1,
           removed_at = CURRENT_TIMESTAMP,
           removal_reason = $2,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [deactivatedBy, removalReason || null, deductionId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee deduction deactivated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deactivateEmployeeDeduction:', error);
      return {
        success: false,
        message: 'Failed to deactivate employee deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Record payment for employee deduction
   */
  async recordPayment(
    deductionId: string,
    paymentAmount: number,
    paymentDate: string
  ): Promise<EmployeeDeductionResponse> {
    try {
      // Check if deduction exists
      const existingDeduction = await query(
        'SELECT * FROM employee_deductions WHERE id = $1',
        [deductionId]
      );

      if (existingDeduction.rows.length === 0) {
        return {
          success: false,
          message: 'Employee deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      const deduction = existingDeduction.rows[0];
      const newRemainingBalance = deduction.remaining_balance - paymentAmount;

      // Update deduction with payment
      const result = await query(
        `UPDATE employee_deductions 
         SET 
           remaining_balance = $1,
           last_payment_date = $2,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [newRemainingBalance, paymentDate, deductionId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payment recorded successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in recordPayment:', error);
      return {
        success: false,
        message: 'Failed to record payment',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Hard delete employee deduction (permanent deletion)
   */
  async hardDeleteEmployeeDeduction(id: string, deleted_by: string): Promise<EmployeeDeductionResponse> {
    try {
      // Check if employee deduction exists
      const existingDeduction = await query(
        'SELECT id FROM employee_deductions WHERE id = $1',
        [id]
      );

      if (existingDeduction.rows.length === 0) {
        return {
          success: false,
          message: 'Employee deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      // Permanently delete the record
      const result = await query(
        'DELETE FROM employee_deductions WHERE id = $1 RETURNING *',
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Failed to delete employee deduction',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee deduction permanently deleted',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in hardDeleteEmployeeDeduction:', error);
      return {
        success: false,
        message: 'Failed to permanently delete employee deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Reactivate employee deduction
   */
  async reactivateEmployeeDeduction(id: string, reactivated_by: string): Promise<EmployeeDeductionResponse> {
    try {
      // Check if employee deduction exists
      const existingDeduction = await query(
        'SELECT id, is_active FROM employee_deductions WHERE id = $1',
        [id]
      );

      if (existingDeduction.rows.length === 0) {
        return {
          success: false,
          message: 'Employee deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      if (existingDeduction.rows[0].is_active) {
        return {
          success: false,
          message: 'Employee deduction is already active',
          timestamp: new Date().toISOString()
        };
      }

      // Reactivate the deduction
      const result = await query(
        `UPDATE employee_deductions 
         SET is_active = true, 
             removed_by = NULL, 
             removed_at = NULL, 
             removal_reason = NULL,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Failed to reactivate employee deduction',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee deduction reactivated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in reactivateEmployeeDeduction:', error);
      return {
        success: false,
        message: 'Failed to reactivate employee deduction',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const employeeDeductionService = new EmployeeDeductionService();
