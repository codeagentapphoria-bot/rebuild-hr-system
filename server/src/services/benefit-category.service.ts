/**
 * Benefit Category Service
 * 
 * This service handles benefit category management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  BenefitCategory, 
  CreateBenefitCategoryRequest, 
  UpdateBenefitCategoryRequest,
  BenefitCategoryResponse,
  BenefitCategoriesResponse
} from '../types/benefits';
import { CustomError } from '../utils/errors';

export class BenefitCategoryService {
  /**
   * Create benefit category
   */
  async createBenefitCategory(data: CreateBenefitCategoryRequest): Promise<BenefitCategoryResponse> {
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

      // Check if benefit category with same name already exists
      const existingCategory = await query(
        'SELECT id FROM benefit_categories WHERE name = $1',
        [name]
      );

      if (existingCategory.rows.length > 0) {
        return {
          success: false,
          message: 'Benefit category with this name already exists',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new benefit category
      const result = await query(
        `INSERT INTO benefit_categories (name, description)
         VALUES ($1, $2)
         RETURNING *`,
        [name, description]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Benefit category created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createBenefitCategory:', error);
      return {
        success: false,
        message: 'Failed to create benefit category',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get benefit category by ID
   */
  async getBenefitCategoryById(id: string): Promise<BenefitCategoryResponse> {
    try {
      const result = await query(
        'SELECT * FROM benefit_categories WHERE id = $1',
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Benefit category not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Benefit category retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getBenefitCategoryById:', error);
      return {
        success: false,
        message: 'Failed to retrieve benefit category',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all benefit categories
   */
  async getAllBenefitCategories(): Promise<BenefitCategoriesResponse> {
    try {
      const result = await query(
        'SELECT * FROM benefit_categories ORDER BY name',
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Benefit categories retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllBenefitCategories:', error);
      return {
        success: false,
        message: 'Failed to retrieve benefit categories',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update benefit category
   */
  async updateBenefitCategory(id: string, data: UpdateBenefitCategoryRequest): Promise<BenefitCategoryResponse> {
    try {
      const { name, description } = data;

      // Get current benefit category
      const currentCategory = await query(
        'SELECT * FROM benefit_categories WHERE id = $1',
        [id]
      );

      if (currentCategory.rows.length === 0) {
        return {
          success: false,
          message: 'Benefit category not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if name already exists (if name is being updated)
      if (name && name !== currentCategory.rows[0].name) {
        const existingCategory = await query(
          'SELECT id FROM benefit_categories WHERE name = $1 AND id != $2',
          [name, id]
        );

        if (existingCategory.rows.length > 0) {
          return {
            success: false,
            message: 'Benefit category with this name already exists',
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
        `UPDATE benefit_categories 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Benefit category updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateBenefitCategory:', error);
      return {
        success: false,
        message: 'Failed to update benefit category',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete benefit category
   */
  async deleteBenefitCategory(id: string): Promise<BenefitCategoryResponse> {
    try {
      // Check if benefit category exists
      const existingCategory = await query(
        'SELECT id FROM benefit_categories WHERE id = $1',
        [id]
      );

      if (existingCategory.rows.length === 0) {
        return {
          success: false,
          message: 'Benefit category not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if benefit category is being used in benefit types
      const benefitTypes = await query(
        'SELECT id FROM benefit_types WHERE category_id = $1',
        [id]
      );

      if (benefitTypes.rows.length > 0) {
        return {
          success: false,
          message: 'Cannot delete benefit category that is being used in benefit types',
          timestamp: new Date().toISOString()
        };
      }

      // Delete benefit category
      await query('DELETE FROM benefit_categories WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Benefit category deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deleteBenefitCategory:', error);
      return {
        success: false,
        message: 'Failed to delete benefit category',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const benefitCategoryService = new BenefitCategoryService();
