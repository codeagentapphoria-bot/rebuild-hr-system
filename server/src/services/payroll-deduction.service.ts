/**
 * Payroll Deduction Service
 * 
 * This service handles payroll deduction management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  PayrollDeduction, 
  PayrollDeductionResponse,
  PayrollDeductionsResponse
} from '../types/payroll';

export class PayrollDeductionService {
  /**
   * Create payroll deduction
   */
  async createPayrollDeduction(
    payroll_record_id: string,
    deduction_type_id: string,
    deduction_name: string,
    deduction_category: string,
    deduction_amount: number
  ): Promise<PayrollDeductionResponse> {
    try {
      // Validate input
      if (!payroll_record_id || !deduction_type_id || !deduction_name || !deduction_category || !deduction_amount) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      if (deduction_amount <= 0) {
        return {
          success: false,
          message: 'Deduction amount must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      // Validate payroll record exists
      const payrollRecord = await query(
        'SELECT id FROM payroll_records WHERE id = $1',
        [payroll_record_id]
      );

      if (payrollRecord.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll record not found',
          timestamp: new Date().toISOString()
        };
      }

      // Validate deduction type exists
      const deductionType = await query(
        'SELECT id FROM deduction_types WHERE id = $1',
        [deduction_type_id]
      );

      if (deductionType.rows.length === 0) {
        return {
          success: false,
          message: 'Deduction type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new payroll deduction
      const result = await query(
        `INSERT INTO payroll_deductions (
          payroll_record_id, deduction_type_id, deduction_name, deduction_category, deduction_amount
        ) VALUES ($1, $2, $3, $4, $5)
        RETURNING *`,
        [payroll_record_id, deduction_type_id, deduction_name, deduction_category, deduction_amount]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll deduction created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createPayrollDeduction:', error);
      return {
        success: false,
        message: 'Failed to create payroll deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll deductions by record
   */
  async getPayrollDeductionsByRecord(payroll_record_id: string): Promise<PayrollDeductionsResponse> {
    try {
      const result = await query(
        `SELECT pd.*, dt.name as deduction_type_name, dc.name as deduction_category_name
         FROM payroll_deductions pd
         LEFT JOIN deduction_types dt ON pd.deduction_type_id = dt.id
         LEFT JOIN deduction_categories dc ON dt.category_id = dc.id
         WHERE pd.payroll_record_id = $1
         ORDER BY pd.deduction_name`,
        [payroll_record_id]
      );

      return {
        success: true,
        data: result.rows,
        message: 'Payroll deductions retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollDeductionsByRecord:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll deductions',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll deduction by ID
   */
  async getPayrollDeductionById(id: string): Promise<PayrollDeductionResponse> {
    try {
      const result = await query(
        `SELECT pd.*, dt.name as deduction_type_name, dc.name as deduction_category_name,
                pr.employee_name, pr.employee_id_number
         FROM payroll_deductions pd
         LEFT JOIN deduction_types dt ON pd.deduction_type_id = dt.id
         LEFT JOIN deduction_categories dc ON dt.category_id = dc.id
         LEFT JOIN payroll_records pr ON pd.payroll_record_id = pr.id
         WHERE pd.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll deduction retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollDeductionById:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update payroll deduction
   */
  async updatePayrollDeduction(
    id: string,
    deduction_name?: string,
    deduction_category?: string,
    deduction_amount?: number
  ): Promise<PayrollDeductionResponse> {
    try {
      // Get current payroll deduction
      const currentDeduction = await query(
        'SELECT * FROM payroll_deductions WHERE id = $1',
        [id]
      );

      if (currentDeduction.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      // Build update query
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramIndex = 1;

      if (deduction_name !== undefined) {
        updateFields.push(`deduction_name = $${paramIndex++}`);
        updateValues.push(deduction_name);
      }
      if (deduction_category !== undefined) {
        updateFields.push(`deduction_category = $${paramIndex++}`);
        updateValues.push(deduction_category);
      }
      if (deduction_amount !== undefined) {
        if (deduction_amount <= 0) {
          return {
            success: false,
            message: 'Deduction amount must be greater than 0',
            timestamp: new Date().toISOString()
          };
        }
        updateFields.push(`deduction_amount = $${paramIndex++}`);
        updateValues.push(deduction_amount);
      }

      if (updateFields.length === 0) {
        return {
          success: false,
          message: 'No fields to update',
          timestamp: new Date().toISOString()
        };
      }

      updateValues.push(id);

      const result = await query(
        `UPDATE payroll_deductions 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll deduction updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updatePayrollDeduction:', error);
      return {
        success: false,
        message: 'Failed to update payroll deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete payroll deduction
   */
  async deletePayrollDeduction(id: string): Promise<PayrollDeductionResponse> {
    try {
      // Check if payroll deduction exists
      const existingDeduction = await query(
        'SELECT id FROM payroll_deductions WHERE id = $1',
        [id]
      );

      if (existingDeduction.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll deduction not found',
          timestamp: new Date().toISOString()
        };
      }

      // Delete payroll deduction
      await query('DELETE FROM payroll_deductions WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Payroll deduction deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deletePayrollDeduction:', error);
      return {
        success: false,
        message: 'Failed to delete payroll deduction',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get employee deductions for payroll calculation
   */
  async getEmployeeDeductionsForPayroll(userId: string): Promise<{ totalDeductions: number; deductions: any[] }> {
    try {
      // Get active deduction types assigned to the employee
      const result = await query(`
        SELECT 
          dt.id,
          ed.id as employee_deduction_id,
          dt.name as deduction_name,
          dc.name as deduction_category,
          ed.monthly_deduction as deduction_amount,
          'monthly' as frequency
        FROM deduction_types dt
        JOIN employee_deductions ed ON dt.id = ed.deduction_type_id
        JOIN deduction_categories dc ON dt.category_id = dc.id
        WHERE ed.user_id = $1 
        AND dt.is_active = true 
        AND ed.is_active = true
        ORDER BY dc.name, dt.name
      `, [userId]);

      const deductions = result.rows;
      console.log(`Deductions for user ${userId}:`, deductions);
      const totalDeductions = deductions.reduce((sum: number, deduction: any) => {
        // Only include monthly deductions for regular payroll
        if (deduction.frequency === 'monthly') {
          return sum + (Number(deduction.deduction_amount) || 0);
        }
        return sum;
      }, 0);
      console.log(`Total deductions calculated: ${totalDeductions}`);

      return {
        totalDeductions,
        deductions
      };

    } catch (error) {
      console.error('Error in getEmployeeDeductionsForPayroll:', error);
      return {
        totalDeductions: 0,
        deductions: []
      };
    }
  }
}

// Export singleton instance
export const payrollDeductionService = new PayrollDeductionService();
