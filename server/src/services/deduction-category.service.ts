/**
 * Deduction Category Service
 * 
 * This service handles deduction category management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  DeductionCategory, 
  CreateDeductionCategoryRequest, 
  UpdateDeductionCategoryRequest,
  DeductionCategoryResponse,
  DeductionCategoriesResponse
} from '../types/deductions';
import { CustomError } from '../utils/errors';

export class DeductionCategoryService {
  /**
   * Create deduction category
   */
  async createDeductionCategory(data: CreateDeductionCategoryRequest): Promise<DeductionCategoryResponse> {
    try {
      const { name, description } = data;

      // Validate input
      if (!name) {
        return {
          success: false,
          message: 'Name is required',
          timestamp: new Date().toISOString()
        };
      }

      // Check if deduction category with same name already exists
      const existingCategory = await query(
        'SELECT id FROM deduction_categories WHERE name = $1',
        [name]
      );

      if (existingCategory.rows.length > 0) {
        return {
          success: false,
          message: 'Deduction category with this name already exists',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new deduction category
      const result = await query(
        `INSERT INTO deduction_categories (name, description)
         VALUES ($1, $2)
         RETURNING *`,
        [name, description]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Deduction category created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createDeductionCategory:', error);
      return {
        success: false,
        message: 'Failed to create deduction category',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get deduction category by ID
   */
  async getDeductionCategoryById(id: string): Promise<DeductionCategoryResponse> {
    try {
      const result = await query(
        'SELECT * FROM deduction_categories WHERE id = $1',
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Deduction category not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Deduction category retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getDeductionCategoryById:', error);
      return {
        success: false,
        message: 'Failed to retrieve deduction category',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all deduction categories
   */
  async getAllDeductionCategories(): Promise<DeductionCategoriesResponse> {
    try {
      const result = await query(
        'SELECT * FROM deduction_categories ORDER BY name',
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Deduction categories retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllDeductionCategories:', error);
      return {
        success: false,
        message: 'Failed to retrieve deduction categories',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update deduction category
   */
  async updateDeductionCategory(id: string, data: UpdateDeductionCategoryRequest): Promise<DeductionCategoryResponse> {
    try {
      const { name, description } = data;

      // Get current deduction category
      const currentCategory = await query(
        'SELECT * FROM deduction_categories WHERE id = $1',
        [id]
      );

      if (currentCategory.rows.length === 0) {
        return {
          success: false,
          message: 'Deduction category not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if name already exists (if name is being updated)
      if (name && name !== currentCategory.rows[0].name) {
        const existingCategory = await query(
          'SELECT id FROM deduction_categories WHERE name = $1 AND id != $2',
          [name, id]
        );

        if (existingCategory.rows.length > 0) {
          return {
            success: false,
            message: 'Deduction category with this name already exists',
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

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE deduction_categories 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Deduction category updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateDeductionCategory:', error);
      return {
        success: false,
        message: 'Failed to update deduction category',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete deduction category
   */
  async deleteDeductionCategory(id: string): Promise<DeductionCategoryResponse> {
    try {
      // Check if deduction category exists
      const existingCategory = await query(
        'SELECT id FROM deduction_categories WHERE id = $1',
        [id]
      );

      if (existingCategory.rows.length === 0) {
        return {
          success: false,
          message: 'Deduction category not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if deduction category is being used in deduction types
      const deductionTypes = await query(
        'SELECT id FROM deduction_types WHERE category_id = $1',
        [id]
      );

      if (deductionTypes.rows.length > 0) {
        return {
          success: false,
          message: 'Cannot delete deduction category that is being used in deduction types',
          timestamp: new Date().toISOString()
        };
      }

      // Delete deduction category
      await query('DELETE FROM deduction_categories WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Deduction category deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deleteDeductionCategory:', error);
      return {
        success: false,
        message: 'Failed to delete deduction category',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const deductionCategoryService = new DeductionCategoryService();
