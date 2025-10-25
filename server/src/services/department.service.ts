/**
 * Department Service
 * 
 * This service handles department management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  Department, 
  CreateDepartmentRequest, 
  UpdateDepartmentRequest, 
  DepartmentResponse, 
  DepartmentsResponse,
  DepartmentError 
} from '../types/department';

export class DepartmentService {
  /**
   * Create a new department
   */
  async createDepartment(createData: CreateDepartmentRequest): Promise<DepartmentResponse> {
    try {
      // Check if department with same name already exists
      const existingDepartment = await query(
        'SELECT id FROM departments WHERE name = $1',
        [createData.name]
      );

      if (existingDepartment.rows.length > 0) {
        return {
          success: false,
          message: 'Department with this name already exists',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new department
      const result = await query(
        `INSERT INTO departments (name, description)
         VALUES ($1, $2)
         RETURNING *`,
        [createData.name, createData.description || null]
      );

      const newDepartment = result.rows[0];

      return {
        success: true,
        data: newDepartment,
        message: 'Department created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to create department',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all departments
   */
  async getAllDepartments(): Promise<DepartmentsResponse> {
    try {
      const result = await query(
        'SELECT * FROM departments ORDER BY name ASC'
      );

      return {
        success: true,
        data: result.rows,
        message: 'Departments retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve departments',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get department by ID
   */
  async getDepartmentById(departmentId: string): Promise<DepartmentResponse> {
    try {
      const result = await query(
        'SELECT * FROM departments WHERE id = $1',
        [departmentId]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Department not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Department retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve department',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update department
   */
  async updateDepartment(departmentId: string, updateData: UpdateDepartmentRequest): Promise<DepartmentResponse> {
    try {
      // Check if department exists
      const existingDepartment = await query(
        'SELECT id FROM departments WHERE id = $1',
        [departmentId]
      );

      if (existingDepartment.rows.length === 0) {
        return {
          success: false,
          message: 'Department not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if name is being changed and if new name already exists
      if (updateData.name) {
        const nameCheck = await query(
          'SELECT id FROM departments WHERE name = $1 AND id != $2',
          [updateData.name, departmentId]
        );

        if (nameCheck.rows.length > 0) {
          return {
            success: false,
            message: 'Department with this name already exists',
            timestamp: new Date().toISOString()
          };
        }
      }

      // Update department
      const result = await query(
        `UPDATE departments 
         SET 
           name = COALESCE($1, name),
           description = COALESCE($2, description),
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [updateData.name, updateData.description, departmentId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Department updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to update department',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete department
   */
  async deleteDepartment(departmentId: string): Promise<DepartmentResponse> {
    try {
      // Check if department exists
      const existingDepartment = await query(
        'SELECT id FROM departments WHERE id = $1',
        [departmentId]
      );

      if (existingDepartment.rows.length === 0) {
        return {
          success: false,
          message: 'Department not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if department has users assigned
      const usersCheck = await query(
        'SELECT COUNT(*) as count FROM users WHERE department_id = $1',
        [departmentId]
      );

      if (parseInt(usersCheck.rows[0].count) > 0) {
        return {
          success: false,
          message: 'Cannot delete department with assigned users',
          timestamp: new Date().toISOString()
        };
      }

      // Delete department
      await query(
        'DELETE FROM departments WHERE id = $1',
        [departmentId]
      );

      return {
        success: true,
        message: 'Department deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to delete department',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get departments without department heads
   */
  async getDepartmentsWithoutHeads(): Promise<DepartmentsResponse> {
    try {
      const result = await query(
        `SELECT d.* FROM departments d
         LEFT JOIN users u ON d.id = u.department_id AND u.role = 'department_head'
         WHERE u.id IS NULL
         ORDER BY d.name ASC`
      );

      return {
        success: true,
        data: result.rows,
        message: 'Departments without heads retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve departments without heads',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const departmentService = new DepartmentService();
