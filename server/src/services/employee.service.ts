/**
 * Employee Service
 * 
 * This service handles employee management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  EmployeeProfile, 
  CreateEmployeeRequest, 
  UpdateEmployeeRequest, 
  EmployeeResponse, 
  EmployeesResponse,
  EmployeeIDGeneration 
} from '../types/employee';

export class EmployeeService {
  /**
   * Generate employee ID in format EMP-YEAR-0000001
   */
  async generateEmployeeId(): Promise<EmployeeIDGeneration> {
    try {
      const currentYear = new Date().getFullYear();
      
      // Get the highest sequence number for current year
      const result = await query(
        `SELECT employee_id FROM users 
         WHERE employee_id LIKE $1 
         ORDER BY employee_id DESC 
         LIMIT 1`,
        [`EMP-${currentYear}-%`]
      );

      let sequence = 1;
      if (result.rows.length > 0) {
        const lastEmployeeId = result.rows[0].employee_id;
        const match = lastEmployeeId.match(/EMP-(\d{4})-(\d{7})/);
        if (match && parseInt(match[1]) === currentYear) {
          sequence = parseInt(match[2]) + 1;
        }
      }

      const employeeId = `EMP-${currentYear}-${sequence.toString().padStart(7, '0')}`;

      return {
        year: currentYear,
        sequence,
        employee_id: employeeId
      };
    } catch (error) {
      throw new Error('Failed to generate employee ID');
    }
  }

  /**
   * Create a new employee
   */
  async createEmployee(createData: CreateEmployeeRequest): Promise<EmployeeResponse> {
    try {
      // Check if user with same email already exists
      const existingUser = await query(
        'SELECT id FROM users WHERE email = $1',
        [createData.email]
      );

      if (existingUser.rows.length > 0) {
        return {
          success: false,
          message: 'User with this email already exists',
          timestamp: new Date().toISOString()
        };
      }

      // Generate employee ID if role is employee
      let employeeId: string | undefined;
      if (createData.role === 'employee') {
        const idGeneration = await this.generateEmployeeId();
        employeeId = idGeneration.employee_id;
      }

      // Insert new employee
      const result = await query(
        `INSERT INTO users (
          email, full_name, position, gender, role, department_id, employee_id, monthly_salary,
          is_active, email_verified, password_reset_token, password_reset_expires, setup_token, setup_token_expires
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *`,
        [
          createData.email,
          createData.full_name,
          createData.position || null,
          createData.gender || null,
          createData.role,
          createData.department_id || null,
          employeeId,
          createData.monthly_salary || null,
          createData.is_active ?? true, // Default to active
          createData.email_verified ?? false, // Default to not verified
          createData.password_reset_token || null,
          createData.password_reset_expires || null,
          createData.setup_token || null,
          createData.setup_token_expires || null
        ]
      );

      const newEmployee = result.rows[0];

      // Get employee profile with department information
      const profileResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1`,
        [newEmployee.id]
      );

      const employeeProfile = this.buildEmployeeProfile(profileResult.rows[0]);

      return {
        success: true,
        data: employeeProfile,
        message: 'Employee created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to create employee',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all employees
   */
  async getAllEmployees(): Promise<EmployeesResponse> {
    try {
      const result = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         ORDER BY u.full_name ASC`
      );

      const employees = result.rows.map((row: any) => this.buildEmployeeProfile(row));

      return {
        success: true,
        data: employees,
        message: 'Employees retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve employees',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get employee by ID
   */
  async getEmployeeById(employeeId: string): Promise<EmployeeResponse> {
    try {
      const result = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1`,
        [employeeId]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Employee not found',
          timestamp: new Date().toISOString()
        };
      }

      const employeeProfile = this.buildEmployeeProfile(result.rows[0]);

      return {
        success: true,
        data: employeeProfile,
        message: 'Employee retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve employee',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update employee
   */
  async updateEmployee(employeeId: string, updateData: UpdateEmployeeRequest): Promise<EmployeeResponse> {
    try {
      // Check if employee exists
      const existingEmployee = await query(
        'SELECT id FROM users WHERE id = $1',
        [employeeId]
      );

      if (existingEmployee.rows.length === 0) {
        return {
          success: false,
          message: 'Employee not found',
          timestamp: new Date().toISOString()
        };
      }

      // Update employee
      const result = await query(
        `UPDATE users 
         SET 
           full_name = COALESCE($1, full_name),
           position = COALESCE($2, position),
           gender = COALESCE($3, gender),
           department_id = COALESCE($4, department_id),
           monthly_salary = COALESCE($5, monthly_salary),
           is_active = COALESCE($6, is_active),
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $7
         RETURNING *`,
        [
          updateData.full_name,
          updateData.position,
          updateData.gender,
          updateData.department_id,
          updateData.monthly_salary,
          updateData.is_active,
          employeeId
        ]
      );

      // Get updated employee profile with department information
      const profileResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1`,
        [employeeId]
      );

      const employeeProfile = this.buildEmployeeProfile(profileResult.rows[0]);

      return {
        success: true,
        data: employeeProfile,
        message: 'Employee updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to update employee',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Delete employee (soft delete by setting is_active to false)
   */
  async deleteEmployee(employeeId: string): Promise<EmployeeResponse> {
    try {
      // Check if employee exists
      const existingEmployee = await query(
        'SELECT id FROM users WHERE id = $1',
        [employeeId]
      );

      if (existingEmployee.rows.length === 0) {
        return {
          success: false,
          message: 'Employee not found',
          timestamp: new Date().toISOString()
        };
      }

      // Soft delete employee
      await query(
        'UPDATE users SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [employeeId]
      );

      return {
        success: true,
        message: 'Employee deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to delete employee',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get employees by department
   */
  async getEmployeesByDepartment(departmentId: string): Promise<EmployeesResponse> {
    try {
      const result = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.department_id = $1 AND u.is_active = true
         ORDER BY u.full_name ASC`,
        [departmentId]
      );

      const employees = result.rows.map((row: any) => this.buildEmployeeProfile(row));

      return {
        success: true,
        data: employees,
        message: 'Department employees retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        success: false,
        message: 'Failed to retrieve department employees',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Build employee profile with department information
   */
  private buildEmployeeProfile(row: any): EmployeeProfile {
    return {
      id: row.id,
      email: row.email,
      full_name: row.full_name,
      position: row.position,
      role: row.role,
      department_id: row.department_id,
      employee_id: row.employee_id,
      monthly_salary: row.monthly_salary,
      is_active: row.is_active,
      email_verified: row.email_verified,
      created_at: row.created_at,
      updated_at: row.updated_at,
      department: row.department_name ? {
        id: row.department_id,
        name: row.department_name,
        description: row.department_description
      } : undefined
    };
  }
}

// Export singleton instance
export const employeeService = new EmployeeService();
