/**
 * Deduction Type Service
 * 
 * This service handles deduction type management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  DeductionType, 
  CreateDeductionTypeRequest, 
  UpdateDeductionTypeRequest,
  DeductionTypeResponse,
  DeductionTypesResponse
} from '../types/deductions';
import { CustomError } from '../utils/errors';

export class DeductionTypeService {
  /**
   * Create deduction type
   */
  async createDeductionType(data: CreateDeductionTypeRequest): Promise<DeductionTypeResponse> {
    try {
      const { name, description, category_id, is_active, created_by } = data;

      // Validate input
      if (!name || !category_id || !created_by) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Check if deduction category exists
      const categoryResult = await query(
        'SELECT id FROM deduction_categories WHERE id = $1',
        [category_id]
      );

      if (categoryResult.rows.length === 0) {
        return {
          success: false,
          message: 'Deduction category not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if deduction type with same name already exists
      const existingDeductionType = await query(
        'SELECT id FROM deduction_types WHERE name = $1',
        [name]
      );

      if (existingDeductionType.rows.length > 0) {
        return {
          success: false,
          message: 'Deduction type with this name already exists',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new deduction type
      const result = await query(
        `INSERT INTO deduction_types (name, description, category_id, is_active, created_by)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [name, description, category_id, is_active, created_by]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Deduction type created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createDeductionType:', error);
      return {
        success: false,
        message: 'Failed to create deduction type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get deduction type by ID
   */
  async getDeductionTypeById(id: string): Promise<DeductionTypeResponse> {
    try {
      const result = await query(
        `SELECT dt.*, dc.name as category_name, dc.description as category_description,
                u.full_name as created_by_name
         FROM deduction_types dt
         LEFT JOIN deduction_categories dc ON dt.category_id = dc.id
         LEFT JOIN users u ON dt.created_by = u.id
         WHERE dt.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Deduction type not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Deduction type retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getDeductionTypeById:', error);
      return {
        success: false,
        message: 'Failed to retrieve deduction type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all deduction types
   */
  async getAllDeductionTypes(): Promise<DeductionTypesResponse> {
    try {
      const result = await query(
        `SELECT dt.*, dc.name as category_name, dc.description as category_description,
                u.full_name as created_by_name
         FROM deduction_types dt
         LEFT JOIN deduction_categories dc ON dt.category_id = dc.id
         LEFT JOIN users u ON dt.created_by = u.id
         ORDER BY dt.name`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Deduction types retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllDeductionTypes:', error);
      return {
        success: false,
        message: 'Failed to retrieve deduction types',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get active deduction types
   */
  async getActiveDeductionTypes(): Promise<DeductionTypesResponse> {
    try {
      const result = await query(
        `SELECT dt.*, dc.name as category_name, dc.description as category_description
         FROM deduction_types dt
         LEFT JOIN deduction_categories dc ON dt.category_id = dc.id
         WHERE dt.is_active = true
         ORDER BY dt.name`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Active deduction types retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getActiveDeductionTypes:', error);
      return {
        success: false,
        message: 'Failed to retrieve active deduction types',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update deduction type
   */
  async updateDeductionType(id: string, data: UpdateDeductionTypeRequest): Promise<DeductionTypeResponse> {
    try {
      const { name, description, category_id, is_active } = data;

      // Get current deduction type
      const currentDeductionType = await query(
        'SELECT * FROM deduction_types WHERE id = $1',
        [id]
      );

      if (currentDeductionType.rows.length === 0) {
        return {
          success: false,
          message: 'Deduction type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if deduction category exists (if category_id is being updated)
      if (category_id && category_id !== currentDeductionType.rows[0].category_id) {
        const categoryResult = await query(
          'SELECT id FROM deduction_categories WHERE id = $1',
          [category_id]
        );

        if (categoryResult.rows.length === 0) {
          return {
            success: false,
            message: 'Deduction category not found',
            timestamp: new Date().toISOString()
          };
        }
      }

      // Check if name already exists (if name is being updated)
      if (name && name !== currentDeductionType.rows[0].name) {
        const existingDeductionType = await query(
          'SELECT id FROM deduction_types WHERE name = $1 AND id != $2',
          [name, id]
        );

        if (existingDeductionType.rows.length > 0) {
          return {
            success: false,
            message: 'Deduction type with this name already exists',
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
      if (is_active !== undefined) {
        updateFields.push(`is_active = $${paramIndex++}`);
        updateValues.push(is_active);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE deduction_types 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Deduction type updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateDeductionType:', error);
      return {
        success: false,
        message: 'Failed to update deduction type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete deduction type
   */
  async deleteDeductionType(id: string): Promise<DeductionTypeResponse> {
    try {
      // Check if deduction type exists
      const existingDeductionType = await query(
        'SELECT id FROM deduction_types WHERE id = $1',
        [id]
      );

      if (existingDeductionType.rows.length === 0) {
        return {
          success: false,
          message: 'Deduction type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if deduction type is being used in employee deductions
      const employeeDeductions = await query(
        'SELECT id FROM employee_deductions WHERE deduction_type_id = $1',
        [id]
      );

      if (employeeDeductions.rows.length > 0) {
        return {
          success: false,
          message: 'Cannot delete deduction type that is being used in employee deductions',
          timestamp: new Date().toISOString()
        };
      }

      // Delete deduction type
      await query('DELETE FROM deduction_types WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Deduction type deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deleteDeductionType:', error);
      return {
        success: false,
        message: 'Failed to delete deduction type',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const deductionTypeService = new DeductionTypeService();
