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
import { jwtService } from './auth/jwt.service';
import { emailService } from './email/email.service';
import { passwordService } from './auth/password.service';
import { v4 as uuidv4 } from 'uuid';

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
      // Check if active user with same email already exists
      const existingUser = await query(
        'SELECT id FROM users WHERE email = $1 AND is_active = true',
        [createData.email]
      );

      if (existingUser.rows.length > 0) {
        return {
          success: false,
          message: 'Active user with this email already exists',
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
      console.log('About to insert employee with data:', {
        email: createData.email,
        full_name: createData.full_name,
        position: createData.position,
        gender: createData.gender,
        role: createData.role,
        department_id: createData.department_id,
        employeeId,
        monthly_salary: createData.monthly_salary,
        is_active: createData.is_active
      });

      const result = await query(
        `INSERT INTO users (
          email, password_hash, full_name, position, role, department_id, employee_id, monthly_salary,
          is_active, email_verified, password_reset_token, password_reset_expires, setup_token, setup_token_expires, gender
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING *`,
        [
          createData.email,
          'TEMP_PASSWORD_PLACEHOLDER', // Temporary placeholder until employee sets up password
          createData.full_name,
          createData.position || null,
          createData.role,
          createData.department_id || null,
          employeeId,
          createData.role === 'employee' ? (createData.monthly_salary || null) : null,
          createData.is_active ?? true, // Default to active
          createData.email_verified ?? false, // Default to not verified
          createData.password_reset_token || null,
          createData.password_reset_expires || null,
          createData.setup_token || null,
          createData.setup_token_expires || null,
          createData.gender || null
        ]
        ).catch(error => {
          console.error('Database error during employee creation:', error);
          throw error;
        });

      const newEmployee = result.rows[0];
      console.log('Employee inserted successfully:', newEmployee.id);

      // Get employee profile with department information
      const profileResult = await query(
        `SELECT u.*, d.name as department_name, d.description as department_description
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE u.id = $1`,
        [newEmployee.id]
      );

      const employeeProfile = this.buildEmployeeProfile(profileResult.rows[0]);

      // Generate setup token and send setup email
      try {
        const setupTokenData = jwtService.generateSetupToken(newEmployee.id, createData.email);
        
        // Update user with setup token
        await query(
          'UPDATE users SET setup_token = $1, setup_token_expires = $2 WHERE id = $3',
          [setupTokenData.token, setupTokenData.expiresAt, newEmployee.id]
        );

        // Send setup email
        const setupUrl = process.env.CORS_ORIGIN || 'http://192.168.1.45:5173';
        await emailService.sendUserSetupEmail({
          userEmail: createData.email,
          userName: createData.full_name,
          userRole: createData.role,
          setupToken: setupTokenData.token,
          setupUrl: `${setupUrl}/setup-password`
        });

        console.log('Setup email sent successfully to:', createData.email);
      } catch (emailError) {
        console.error('Failed to send setup email:', emailError);
        // Don't fail the employee creation if email fails
      }

      return {
        success: true,
        data: employeeProfile,
        message: 'Employee created successfully. Setup email sent.',
        timestamp: new Date().toISOString()
      };

    } catch (error: any) {
      console.error('Error in createEmployee service:', error);
      console.error('Error details:', error.message, error.code, error.detail);
      
      return {
        success: false,
        message: error.message || 'Failed to create employee',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Bulk create employees from CSV data
   */
  async bulkCreateEmployees(employeesData: CreateEmployeeRequest[]): Promise<{
    success: boolean;
    data?: any[];
    errors?: any[];
    message: string;
    timestamp: string;
  }> {
    const results: any[] = [];
    const errors: any[] = [];

    for (let i = 0; i < employeesData.length; i++) {
      const employeeData = employeesData[i];
      
      try {
        // Validate required fields
        if (!employeeData.email || !employeeData.full_name) {
          errors.push({
            row: i + 1,
            email: employeeData.email || 'N/A',
            error: 'Missing required fields: email and full_name are required'
          });
          continue;
        }

        // Check if email already exists
        const existingUser = await query(
          'SELECT id FROM users WHERE email = $1',
          [employeeData.email]
        );

        if (existingUser.rows.length > 0) {
          errors.push({
            row: i + 1,
            email: employeeData.email,
            error: 'Email already exists'
          });
          continue;
        }

        // Generate employee ID
        const employeeIdResult = await this.generateEmployeeId();
        if (!employeeIdResult.employee_id) {
          errors.push({
            row: i + 1,
            email: employeeData.email,
            error: 'Failed to generate employee ID'
          });
          continue;
        }

        // Create temporary password (will be replaced during setup)
        const tempPassword = uuidv4();
        const hashedPassword = await passwordService.hashPassword(tempPassword);

        // Insert new employee
        const insertResult = await query(
          `INSERT INTO users (
            email, password_hash, full_name, position, gender, role, department_id, 
            employee_id, monthly_salary, is_active, email_verified
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          RETURNING *`,
          [
            employeeData.email,
            hashedPassword,
            employeeData.full_name,
            employeeData.position || '',
            employeeData.gender || 'male',
            'employee',
            employeeData.department_id,
            employeeIdResult.employee_id,
            employeeData.monthly_salary || null,
            employeeData.is_active ?? true,
            false
          ]
        );

        const newEmployee = insertResult.rows[0];

        // Get employee profile
        const profileResult = await query(
          `SELECT u.*, d.name as department_name, d.description as department_description
           FROM users u
           LEFT JOIN departments d ON u.department_id = d.id
           WHERE u.id = $1`,
          [newEmployee.id]
        );

        const employeeProfile = this.buildEmployeeProfile(profileResult.rows[0]);

        // Generate setup token and send setup email
        try {
          const setupTokenData = jwtService.generateSetupToken(newEmployee.id, employeeData.email);
          
          // Update user with setup token
          await query(
            'UPDATE users SET setup_token = $1, setup_token_expires = $2 WHERE id = $3',
            [setupTokenData.token, setupTokenData.expiresAt, newEmployee.id]
          );

          // Send setup email
          const setupUrl = process.env.CORS_ORIGIN || 'http://192.168.1.45:5173';
          await emailService.sendUserSetupEmail({
            userEmail: employeeData.email,
            userName: employeeData.full_name,
            userRole: 'employee',
            setupToken: setupTokenData.token,
            setupUrl: `${setupUrl}/setup-password`
          });

          console.log(`Setup email sent successfully to: ${employeeData.email}`);
        } catch (emailError) {
          console.error(`Failed to send setup email for ${employeeData.email}:`, emailError);
          // Don't fail the employee creation if email fails, but log it
          errors.push({
            row: i + 1,
            email: employeeData.email,
            warning: 'Employee created but setup email failed to send'
          });
        }

        results.push({
          row: i + 1,
          employee: employeeProfile,
          success: true
        });

      } catch (error: any) {
        console.error(`Error creating employee at row ${i + 1}:`, error);
        errors.push({
          row: i + 1,
          email: employeeData.email || 'N/A',
          error: error.message || 'Failed to create employee'
        });
      }
    }

    return {
      success: errors.length === 0,
      data: results,
      errors: errors,
      message: `Bulk import completed. ${results.length} employees created successfully, ${errors.length} errors.`,
      timestamp: new Date().toISOString()
    };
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
         WHERE u.role = 'employee'
         ORDER BY u.is_active DESC, u.full_name ASC`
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
      console.log('Delete employee service called with ID:', employeeId);
      
      // Check if employee exists
      const existingEmployee = await query(
        'SELECT id, full_name, role FROM users WHERE id = $1',
        [employeeId]
      );

      console.log('Existing employee check result:', existingEmployee.rows);

      if (existingEmployee.rows.length === 0) {
        console.log('Employee not found');
        return {
          success: false,
          message: 'Employee not found',
          timestamp: new Date().toISOString()
        };
      }

      console.log('Employee found, proceeding with soft delete:', existingEmployee.rows[0]);

      // Soft delete employee
      const deleteResult = await query(
        'UPDATE users SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [employeeId]
      );

      console.log('Soft delete result:', deleteResult);

      return {
        success: true,
        message: 'Employee deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deleteEmployee service:', error);
      return {
        success: false,
        message: 'Failed to delete employee',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Reactivate employee (set is_active to true)
   */
  async reactivateEmployee(employeeId: string): Promise<EmployeeResponse> {
    try {
      console.log('Reactivate employee service called with ID:', employeeId);
      
      // Check if employee exists and get their email
      const existingEmployee = await query(
        'SELECT id, full_name, email FROM users WHERE id = $1',
        [employeeId]
      );

      if (existingEmployee.rows.length === 0) {
        return {
          success: false,
          message: 'Employee not found',
          timestamp: new Date().toISOString()
        };
      }

      const employee = existingEmployee.rows[0];
      console.log('Employee found for reactivation:', employee);

      // Check if another active user is using this email
      const emailConflict = await query(
        'SELECT id, full_name FROM users WHERE email = $1 AND is_active = true AND id != $2',
        [employee.email, employeeId]
      );

      if (emailConflict.rows.length > 0) {
        return {
          success: false,
          message: `Cannot reactivate employee. Email ${employee.email} is currently being used by another active user (${emailConflict.rows[0].full_name})`,
          timestamp: new Date().toISOString()
        };
      }

      // Reactivate employee
      const reactivateResult = await query(
        'UPDATE users SET is_active = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [employeeId]
      );

      console.log('Employee reactivated successfully:', reactivateResult);

      return {
        success: true,
        message: 'Employee reactivated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in reactivateEmployee service:', error);
      return {
        success: false,
        message: 'Failed to reactivate employee',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Hard delete employee (permanently remove from database)
   */
  async hardDeleteEmployee(employeeId: string): Promise<EmployeeResponse> {
    try {
      console.log('Hard delete employee service called with ID:', employeeId);
      
      // Check if employee exists
      const existingEmployee = await query(
        'SELECT id, full_name, email FROM users WHERE id = $1',
        [employeeId]
      );

      if (existingEmployee.rows.length === 0) {
        return {
          success: false,
          message: 'Employee not found',
          timestamp: new Date().toISOString()
        };
      }

      const employee = existingEmployee.rows[0];
      console.log('Employee found for hard delete:', employee);

      // Permanently delete employee (this will cascade delete related records due to foreign key constraints)
      const deleteResult = await query(
        'DELETE FROM users WHERE id = $1',
        [employeeId]
      );

      console.log('Employee hard deleted successfully:', deleteResult);

      return {
        success: true,
        message: 'Employee permanently deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in hardDeleteEmployee service:', error);
      return {
        success: false,
        message: 'Failed to permanently delete employee',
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
