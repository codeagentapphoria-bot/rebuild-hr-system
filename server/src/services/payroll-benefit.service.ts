/**
 * Payroll Benefit Service
 * 
 * This service handles payroll benefit management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  PayrollBenefit, 
  PayrollBenefitResponse,
  PayrollBenefitsResponse
} from '../types/payroll';

export class PayrollBenefitService {
  /**
   * Create payroll benefit
   */
  async createPayrollBenefit(
    payroll_record_id: string,
    benefit_type_id: string,
    benefit_name: string,
    benefit_category: string,
    benefit_amount: number
  ): Promise<PayrollBenefitResponse> {
    try {
      // Validate input
      if (!payroll_record_id || !benefit_type_id || !benefit_name || !benefit_category || !benefit_amount) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      if (benefit_amount <= 0) {
        return {
          success: false,
          message: 'Benefit amount must be greater than 0',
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

      // Validate benefit type exists
      const benefitType = await query(
        'SELECT id FROM benefit_types WHERE id = $1',
        [benefit_type_id]
      );

      if (benefitType.rows.length === 0) {
        return {
          success: false,
          message: 'Benefit type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new payroll benefit
      const result = await query(
        `INSERT INTO payroll_benefits (
          payroll_record_id, benefit_type_id, benefit_name, benefit_category, benefit_amount
        ) VALUES ($1, $2, $3, $4, $5)
        RETURNING *`,
        [payroll_record_id, benefit_type_id, benefit_name, benefit_category, benefit_amount]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll benefit created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createPayrollBenefit:', error);
      return {
        success: false,
        message: 'Failed to create payroll benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll benefits by record
   */
  async getPayrollBenefitsByRecord(payroll_record_id: string): Promise<PayrollBenefitsResponse> {
    try {
      const result = await query(
        `SELECT pb.*, bt.name as benefit_type_name, bc.name as benefit_category_name
         FROM payroll_benefits pb
         LEFT JOIN benefit_types bt ON pb.benefit_type_id = bt.id
         LEFT JOIN benefit_categories bc ON bt.category_id = bc.id
         WHERE pb.payroll_record_id = $1
         ORDER BY pb.benefit_name`,
        [payroll_record_id]
      );

      return {
        success: true,
        data: result.rows,
        message: 'Payroll benefits retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollBenefitsByRecord:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll benefits',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get payroll benefit by ID
   */
  async getPayrollBenefitById(id: string): Promise<PayrollBenefitResponse> {
    try {
      const result = await query(
        `SELECT pb.*, bt.name as benefit_type_name, bc.name as benefit_category_name,
                pr.employee_name, pr.employee_id_number
         FROM payroll_benefits pb
         LEFT JOIN benefit_types bt ON pb.benefit_type_id = bt.id
         LEFT JOIN benefit_categories bc ON bt.category_id = bc.id
         LEFT JOIN payroll_records pr ON pb.payroll_record_id = pr.id
         WHERE pb.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll benefit not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll benefit retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPayrollBenefitById:', error);
      return {
        success: false,
        message: 'Failed to retrieve payroll benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update payroll benefit
   */
  async updatePayrollBenefit(
    id: string,
    benefit_name?: string,
    benefit_category?: string,
    benefit_amount?: number
  ): Promise<PayrollBenefitResponse> {
    try {
      // Get current payroll benefit
      const currentBenefit = await query(
        'SELECT * FROM payroll_benefits WHERE id = $1',
        [id]
      );

      if (currentBenefit.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll benefit not found',
          timestamp: new Date().toISOString()
        };
      }

      // Build update query
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramIndex = 1;

      if (benefit_name !== undefined) {
        updateFields.push(`benefit_name = $${paramIndex++}`);
        updateValues.push(benefit_name);
      }
      if (benefit_category !== undefined) {
        updateFields.push(`benefit_category = $${paramIndex++}`);
        updateValues.push(benefit_category);
      }
      if (benefit_amount !== undefined) {
        if (benefit_amount <= 0) {
          return {
            success: false,
            message: 'Benefit amount must be greater than 0',
            timestamp: new Date().toISOString()
          };
        }
        updateFields.push(`benefit_amount = $${paramIndex++}`);
        updateValues.push(benefit_amount);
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
        `UPDATE payroll_benefits 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Payroll benefit updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updatePayrollBenefit:', error);
      return {
        success: false,
        message: 'Failed to update payroll benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete payroll benefit
   */
  async deletePayrollBenefit(id: string): Promise<PayrollBenefitResponse> {
    try {
      // Check if payroll benefit exists
      const existingBenefit = await query(
        'SELECT id FROM payroll_benefits WHERE id = $1',
        [id]
      );

      if (existingBenefit.rows.length === 0) {
        return {
          success: false,
          message: 'Payroll benefit not found',
          timestamp: new Date().toISOString()
        };
      }

      // Delete payroll benefit
      await query('DELETE FROM payroll_benefits WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Payroll benefit deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deletePayrollBenefit:', error);
      return {
        success: false,
        message: 'Failed to delete payroll benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get employee benefits for payroll calculation
   */
  async getEmployeeBenefitsForPayroll(userId: string): Promise<{ totalBenefits: number; benefits: any[] }> {
    try {
      // Get active benefit types assigned to the employee
      const result = await query(`
        SELECT 
          bt.id,
          bt.name as benefit_name,
          bc.name as benefit_category,
          bt.value as benefit_amount,
          bt.frequency
        FROM benefit_types bt
        JOIN employee_benefits eb ON bt.id = eb.benefit_type_id
        JOIN benefit_categories bc ON bt.category_id = bc.id
        WHERE eb.user_id = $1 
        AND bt.is_active = true 
        AND eb.is_active = true
        ORDER BY bc.name, bt.name
      `, [userId]);

      const benefits = result.rows;
      console.log(`Benefits for user ${userId}:`, benefits);
      const totalBenefits = benefits.reduce((sum: number, benefit: any) => {
        // Only include monthly benefits for regular payroll
        if (benefit.frequency === 'monthly') {
          return sum + (Number(benefit.benefit_amount) || 0);
        }
        return sum;
      }, 0);
      console.log(`Total benefits calculated: ${totalBenefits}`);

      return {
        totalBenefits,
        benefits
      };

    } catch (error) {
      console.error('Error in getEmployeeBenefitsForPayroll:', error);
      return {
        totalBenefits: 0,
        benefits: []
      };
    }
  }
}

// Export singleton instance
export const payrollBenefitService = new PayrollBenefitService();
