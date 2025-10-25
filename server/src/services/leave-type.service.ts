/**
 * Leave Type Service
 * 
 * This service handles leave type management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  LeaveType, 
  CreateLeaveTypeRequest, 
  UpdateLeaveTypeRequest,
  LeaveTypeResponse,
  LeaveTypesResponse
} from '../types/leave';
import { CustomError } from '../utils/errors';

export class LeaveTypeService {
  /**
   * Create leave type
   */
  async createLeaveType(data: CreateLeaveTypeRequest): Promise<LeaveTypeResponse> {
    try {
      const { name, description, is_unlimited, default_days, is_gender_specific, applicable_gender, created_by } = data;

      // Validate input
      if (!name || !created_by) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate leave type rules
      if (!is_unlimited && (!default_days || default_days <= 0)) {
        return {
          success: false,
          message: 'Default days must be greater than 0 for limited leave types',
          timestamp: new Date().toISOString()
        };
      }

      if (is_gender_specific && !applicable_gender) {
        return {
          success: false,
          message: 'Applicable gender is required for gender-specific leave types',
          timestamp: new Date().toISOString()
        };
      }

      if (applicable_gender && !['male', 'female'].includes(applicable_gender)) {
        return {
          success: false,
          message: 'Applicable gender must be either male or female',
          timestamp: new Date().toISOString()
        };
      }

      // Check if leave type with same name already exists
      const existingLeaveType = await query(
        'SELECT id FROM leave_types WHERE name = $1',
        [name]
      );

      if (existingLeaveType.rows.length > 0) {
        return {
          success: false,
          message: 'Leave type with this name already exists',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new leave type
      const result = await query(
        `INSERT INTO leave_types (
          name, description, is_unlimited, default_days, is_gender_specific, 
          applicable_gender, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *`,
        [name, description, is_unlimited, default_days || 0, is_gender_specific, applicable_gender, created_by]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave type created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createLeaveType:', error);
      return {
        success: false,
        message: 'Failed to create leave type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get leave type by ID
   */
  async getLeaveTypeById(id: string): Promise<LeaveTypeResponse> {
    try {
      const result = await query(
        'SELECT * FROM leave_types WHERE id = $1',
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Leave type not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave type retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getLeaveTypeById:', error);
      return {
        success: false,
        message: 'Failed to retrieve leave type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all leave types
   */
  async getAllLeaveTypes(): Promise<LeaveTypesResponse> {
    try {
      const result = await query(
        'SELECT * FROM leave_types ORDER BY name',
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Leave types retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllLeaveTypes:', error);
      return {
        success: false,
        message: 'Failed to retrieve leave types',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update leave type
   */
  async updateLeaveType(id: string, data: UpdateLeaveTypeRequest): Promise<LeaveTypeResponse> {
    try {
      const { name, description, is_unlimited, default_days, is_gender_specific, applicable_gender } = data;

      // Get current leave type
      const currentLeaveType = await query(
        'SELECT * FROM leave_types WHERE id = $1',
        [id]
      );

      if (currentLeaveType.rows.length === 0) {
        return {
          success: false,
          message: 'Leave type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Validate leave type rules
      if (is_unlimited !== undefined && !is_unlimited && default_days !== undefined && default_days <= 0) {
        return {
          success: false,
          message: 'Default days must be greater than 0 for limited leave types',
          timestamp: new Date().toISOString()
        };
      }

      if (is_gender_specific !== undefined && is_gender_specific && applicable_gender !== undefined && !applicable_gender) {
        return {
          success: false,
          message: 'Applicable gender is required for gender-specific leave types',
          timestamp: new Date().toISOString()
        };
      }

      if (applicable_gender && !['male', 'female'].includes(applicable_gender)) {
        return {
          success: false,
          message: 'Applicable gender must be either male or female',
          timestamp: new Date().toISOString()
        };
      }

      // Check if name already exists (if name is being updated)
      if (name && name !== currentLeaveType.rows[0].name) {
        const existingLeaveType = await query(
          'SELECT id FROM leave_types WHERE name = $1 AND id != $2',
          [name, id]
        );

        if (existingLeaveType.rows.length > 0) {
          return {
            success: false,
            message: 'Leave type with this name already exists',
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
      if (is_unlimited !== undefined) {
        updateFields.push(`is_unlimited = $${paramIndex++}`);
        updateValues.push(is_unlimited);
      }
      if (default_days !== undefined) {
        updateFields.push(`default_days = $${paramIndex++}`);
        updateValues.push(default_days);
      }
      if (is_gender_specific !== undefined) {
        updateFields.push(`is_gender_specific = $${paramIndex++}`);
        updateValues.push(is_gender_specific);
      }
      if (applicable_gender !== undefined) {
        updateFields.push(`applicable_gender = $${paramIndex++}`);
        updateValues.push(applicable_gender);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE leave_types 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave type updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateLeaveType:', error);
      return {
        success: false,
        message: 'Failed to update leave type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete leave type
   */
  async deleteLeaveType(id: string): Promise<LeaveTypeResponse> {
    try {
      // Check if leave type exists
      const existingLeaveType = await query(
        'SELECT id FROM leave_types WHERE id = $1',
        [id]
      );

      if (existingLeaveType.rows.length === 0) {
        return {
          success: false,
          message: 'Leave type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if leave type is being used in leave requests
      const leaveRequests = await query(
        'SELECT id FROM leave_requests WHERE leave_type_id = $1',
        [id]
      );

      if (leaveRequests.rows.length > 0) {
        return {
          success: false,
          message: 'Cannot delete leave type that is being used in leave requests',
          timestamp: new Date().toISOString()
        };
      }

      // Delete leave type
      await query('DELETE FROM leave_types WHERE id = $1', [id]);

      return {
        success: true,
        message: 'Leave type deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deleteLeaveType:', error);
      return {
        success: false,
        message: 'Failed to delete leave type',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get leave types for a specific gender
   */
  async getLeaveTypesByGender(gender?: 'male' | 'female'): Promise<LeaveTypesResponse> {
    try {
      let queryText = 'SELECT * FROM leave_types WHERE 1=1';
      const queryParams: any[] = [];

      if (gender) {
        queryText += ' AND (is_gender_specific = FALSE OR applicable_gender = $1)';
        queryParams.push(gender);
      } else {
        queryText += ' AND is_gender_specific = FALSE';
      }

      queryText += ' ORDER BY name';

      const result = await query(queryText, queryParams);

      return {
        success: true,
        data: result.rows,
        message: 'Leave types retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getLeaveTypesByGender:', error);
      return {
        success: false,
        message: 'Failed to retrieve leave types',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const leaveTypeService = new LeaveTypeService();
