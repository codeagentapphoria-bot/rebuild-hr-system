/**
 * Benefit Type Service
 * 
 * This service handles benefit type management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  BenefitType, 
  CreateBenefitTypeRequest, 
  UpdateBenefitTypeRequest,
  BenefitTypeResponse,
  BenefitTypesResponse
} from '../types/benefits';
import { CustomError } from '../utils/errors';

export class BenefitTypeService {
  /**
   * Create benefit type
   */
  async createBenefitType(data: CreateBenefitTypeRequest): Promise<BenefitTypeResponse> {
    try {
      const { name, description, category_id, value, frequency, payment_month, payment_day, is_active, is_taxable, created_by } = data;

      // Validate input
      if (!name || !category_id || !value || !frequency || !created_by) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate benefit type rules
      if (value <= 0) {
        return {
          success: false,
          message: 'Benefit value must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (!['monthly', 'yearly'].includes(frequency)) {
        return {
          success: false,
          message: 'Frequency must be either monthly or yearly',
          timestamp: new Date().toISOString()
        };
      }

      if (frequency === 'yearly' && (!payment_month || !payment_day)) {
        return {
          success: false,
          message: 'Payment month and day are required for yearly benefits',
          timestamp: new Date().toISOString()
        };
      }

      if (payment_month && (payment_month < 1 || payment_month > 12)) {
        return {
          success: false,
          message: 'Payment month must be between 1 and 12',
          timestamp: new Date().toISOString()
        };
      }

      if (payment_day && (payment_day < 1 || payment_day > 31)) {
        return {
          success: false,
          message: 'Payment day must be between 1 and 31',
          timestamp: new Date().toISOString()
        };
      }

      // Check if benefit category exists
      const categoryResult = await query(
        'SELECT id FROM benefit_categories WHERE id = $1',
        [category_id]
      );

      if (categoryResult.rows.length === 0) {
        return {
          success: false,
          message: 'Benefit category not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if benefit type with same name already exists
      const existingBenefitType = await query(
        'SELECT id FROM benefit_types WHERE name = $1',
        [name]
      );

      if (existingBenefitType.rows.length > 0) {
        return {
          success: false,
          message: 'Benefit type with this name already exists',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new benefit type
      const result = await query(
        `INSERT INTO benefit_types (
          name, description, category_id, value, frequency, payment_month, payment_day, 
          is_active, is_taxable, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [name, description, category_id, value, frequency, payment_month, payment_day, is_active, is_taxable, created_by]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Benefit type created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createBenefitType:', error);
      return {
        success: false,
        message: 'Failed to create benefit type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get benefit type by ID
   */
  async getBenefitTypeById(id: string): Promise<BenefitTypeResponse> {
    try {
      const result = await query(
        `SELECT bt.*, bc.name as category_name, bc.description as category_description,
                u.full_name as created_by_name
         FROM benefit_types bt
         LEFT JOIN benefit_categories bc ON bt.category_id = bc.id
         LEFT JOIN users u ON bt.created_by = u.id
         WHERE bt.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Benefit type not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Benefit type retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getBenefitTypeById:', error);
      return {
        success: false,
        message: 'Failed to retrieve benefit type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all benefit types
   */
  async getAllBenefitTypes(): Promise<BenefitTypesResponse> {
    try {
      const result = await query(
        `SELECT bt.*, bc.name as category_name, bc.description as category_description,
                u.full_name as created_by_name
         FROM benefit_types bt
         LEFT JOIN benefit_categories bc ON bt.category_id = bc.id
         LEFT JOIN users u ON bt.created_by = u.id
         ORDER BY bt.name`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Benefit types retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllBenefitTypes:', error);
      return {
        success: false,
        message: 'Failed to retrieve benefit types',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get active benefit types
   */
  async getActiveBenefitTypes(): Promise<BenefitTypesResponse> {
    try {
      const result = await query(
        `SELECT bt.*, bc.name as category_name, bc.description as category_description
         FROM benefit_types bt
         LEFT JOIN benefit_categories bc ON bt.category_id = bc.id
         WHERE bt.is_active = true
         ORDER BY bt.name`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Active benefit types retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getActiveBenefitTypes:', error);
      return {
        success: false,
        message: 'Failed to retrieve active benefit types',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update benefit type
   */
  async updateBenefitType(id: string, data: UpdateBenefitTypeRequest): Promise<BenefitTypeResponse> {
    try {
      const { name, description, category_id, value, frequency, payment_month, payment_day, is_active, is_taxable } = data;

      // Get current benefit type
      const currentBenefitType = await query(
        'SELECT * FROM benefit_types WHERE id = $1',
        [id]
      );

      if (currentBenefitType.rows.length === 0) {
        return {
          success: false,
          message: 'Benefit type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Validate benefit type rules
      if (value !== undefined && value <= 0) {
        return {
          success: false,
          message: 'Benefit value must be greater than 0',
          timestamp: new Date().toISOString()
        };
      }

      if (frequency && !['monthly', 'yearly'].includes(frequency)) {
        return {
          success: false,
          message: 'Frequency must be either monthly or yearly',
          timestamp: new Date().toISOString()
        };
      }

      if (frequency === 'yearly' && (!payment_month || !payment_day)) {
        return {
          success: false,
          message: 'Payment month and day are required for yearly benefits',
          timestamp: new Date().toISOString()
        };
      }

      if (payment_month && (payment_month < 1 || payment_month > 12)) {
        return {
          success: false,
          message: 'Payment month must be between 1 and 12',
          timestamp: new Date().toISOString()
        };
      }

      if (payment_day && (payment_day < 1 || payment_day > 31)) {
        return {
          success: false,
          message: 'Payment day must be between 1 and 31',
          timestamp: new Date().toISOString()
        };
      }

      // Check if benefit category exists (if category_id is being updated)
      if (category_id && category_id !== currentBenefitType.rows[0].category_id) {
        const categoryResult = await query(
          'SELECT id FROM benefit_categories WHERE id = $1',
          [category_id]
        );

        if (categoryResult.rows.length === 0) {
          return {
            success: false,
            message: 'Benefit category not found',
            timestamp: new Date().toISOString()
          };
        }
      }

      // Check if name already exists (if name is being updated)
      if (name && name !== currentBenefitType.rows[0].name) {
        const existingBenefitType = await query(
          'SELECT id FROM benefit_types WHERE name = $1 AND id != $2',
          [name, id]
        );

        if (existingBenefitType.rows.length > 0) {
          return {
            success: false,
            message: 'Benefit type with this name already exists',
            timestamp: new Date().toISOString()
          };
        }
      }

      // Build update query
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramIndex = 1;

      if (name !== undefined) {
        updateFields.push(`name = $${paramIndex++}`);
        updateValues.push(name);
      }
      if (description !== undefined) {
        updateFields.push(`description = $${paramIndex++}`);
        updateValues.push(description);
      }
      if (category_id !== undefined) {
        updateFields.push(`category_id = $${paramIndex++}`);
        updateValues.push(category_id);
      }
      if (value !== undefined) {
        updateFields.push(`value = $${paramIndex++}`);
        updateValues.push(value);
      }
      if (frequency !== undefined) {
        updateFields.push(`frequency = $${paramIndex++}`);
        updateValues.push(frequency);
      }
      if (payment_month !== undefined) {
        updateFields.push(`payment_month = $${paramIndex++}`);
        updateValues.push(payment_month);
      }
      if (payment_day !== undefined) {
        updateFields.push(`payment_day = $${paramIndex++}`);
        updateValues.push(payment_day);
      }
      if (is_active !== undefined) {
        updateFields.push(`is_active = $${paramIndex++}`);
        updateValues.push(is_active);
      }
      if (is_taxable !== undefined) {
        updateFields.push(`is_taxable = $${paramIndex++}`);
        updateValues.push(is_taxable);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE benefit_types 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Benefit type updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateBenefitType:', error);
      return {
        success: false,
        message: 'Failed to update benefit type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete benefit type
   */
  async deleteBenefitType(id: string): Promise<BenefitTypeResponse> {
    try {
      // Check if benefit type exists
      const existingBenefitType = await query(
        'SELECT id FROM benefit_types WHERE id = $1',
        [id]
      );

      if (existingBenefitType.rows.length === 0) {
        return {
          success: false,
          message: 'Benefit type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if benefit type is being used in employee benefits
      const employeeBenefits = await query(
        'SELECT id FROM employee_benefits WHERE benefit_type_id = $1',
        [id]
      );

      if (employeeBenefits.rows.length > 0) {
        return {
          success: false,
          message: 'Cannot delete benefit type that is being used in employee benefits',
          timestamp: new Date().toISOString()
        };
      }

      // Delete benefit type
      await query('DELETE FROM benefit_types WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Benefit type deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deleteBenefitType:', error);
      return {
        success: false,
        message: 'Failed to delete benefit type',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const benefitTypeService = new BenefitTypeService();
