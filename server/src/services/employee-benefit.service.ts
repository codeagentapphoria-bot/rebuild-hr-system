/**
 * Employee Benefit Service
 * 
 * This service handles employee benefit management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  EmployeeBenefit, 
  CreateEmployeeBenefitRequest, 
  UpdateEmployeeBenefitRequest,
  EmployeeBenefitResponse,
  EmployeeBenefitsResponse
} from '../types/benefits';
import { CustomError } from '../utils/errors';

export class EmployeeBenefitService {
  /**
   * Create employee benefit
   */
  async createEmployeeBenefit(data: CreateEmployeeBenefitRequest): Promise<EmployeeBenefitResponse> {
    try {
      const { user_id, benefit_type_id, assigned_by } = data;

      // Validate input
      if (!user_id || !benefit_type_id || !assigned_by) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Check if user exists
      const userResult = await query(
        'SELECT id FROM users WHERE id = $1',
        [user_id]
      );

      if (userResult.rows.length === 0) {
        return {
          success: false,
          message: 'User not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if benefit type exists
      const benefitTypeResult = await query(
        'SELECT id FROM benefit_types WHERE id = $1',
        [benefit_type_id]
      );

      if (benefitTypeResult.rows.length === 0) {
        return {
          success: false,
          message: 'Benefit type not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if employee benefit already exists
      const existingBenefit = await query(
        'SELECT id FROM employee_benefits WHERE user_id = $1 AND benefit_type_id = $2',
        [user_id, benefit_type_id]
      );

      if (existingBenefit.rows.length > 0) {
        return {
          success: false,
          message: 'Employee benefit already exists for this user and benefit type',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new employee benefit
      const result = await query(
        `INSERT INTO employee_benefits (
          user_id, benefit_type_id, is_active, assigned_by, assigned_at,
          removed_by, removed_at, removal_reason
        ) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, $5, $6, $7)
        RETURNING *`,
        [
          user_id, 
          benefit_type_id, 
          true, // is_active (default to active when assigned)
          assigned_by,
          null, // removed_by (will be set when benefit is removed)
          null, // removed_at (will be set when benefit is removed)
          null  // removal_reason (will be set when benefit is removed)
        ]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee benefit created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createEmployeeBenefit:', error);
      return {
        success: false,
        message: 'Failed to create employee benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get employee benefit by ID
   */
  async getEmployeeBenefitById(id: string): Promise<EmployeeBenefitResponse> {
    try {
      const result = await query(
        `SELECT eb.*, u.full_name, u.employee_id, d.name as department_name,
                bt.name as benefit_type_name, bt.description as benefit_type_description,
                bt.value as benefit_value, bt.frequency as benefit_frequency,
                bc.name as benefit_category_name,
                assigned_by_user.full_name as assigned_by_name,
                removed_by_user.full_name as removed_by_name
         FROM employee_benefits eb
         JOIN users u ON eb.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         JOIN benefit_types bt ON eb.benefit_type_id = bt.id
         LEFT JOIN benefit_categories bc ON bt.category_id = bc.id
         LEFT JOIN users assigned_by_user ON eb.assigned_by = assigned_by_user.id
         LEFT JOIN users removed_by_user ON eb.removed_by = removed_by_user.id
         WHERE eb.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Employee benefit not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee benefit retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getEmployeeBenefitById:', error);
      return {
        success: false,
        message: 'Failed to retrieve employee benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get employee benefits for a specific user
   */
  async getEmployeeBenefitsByUser(user_id: string): Promise<EmployeeBenefitsResponse> {
    try {
      const result = await query(
        `SELECT eb.*, u.full_name, u.employee_id, d.name as department_name,
                bt.name as benefit_type_name, bt.description as benefit_type_description,
                bt.value as benefit_value, bt.frequency as benefit_frequency,
                bc.name as benefit_category_name,
                assigned_by_user.full_name as assigned_by_name,
                removed_by_user.full_name as removed_by_name
         FROM employee_benefits eb
         JOIN users u ON eb.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         JOIN benefit_types bt ON eb.benefit_type_id = bt.id
         LEFT JOIN benefit_categories bc ON bt.category_id = bc.id
         LEFT JOIN users assigned_by_user ON eb.assigned_by = assigned_by_user.id
         LEFT JOIN users removed_by_user ON eb.removed_by = removed_by_user.id
         WHERE eb.user_id = $1
         ORDER BY bt.name`,
        [user_id]
      );

      return {
        success: true,
        data: result.rows,
        message: 'Employee benefits retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getEmployeeBenefitsByUser:', error);
      return {
        success: false,
        message: 'Failed to retrieve employee benefits',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all employee benefits
   */
  async getAllEmployeeBenefits(): Promise<EmployeeBenefitsResponse> {
    try {
      const result = await query(
        `SELECT eb.*, u.full_name, u.employee_id, d.name as department_name,
                bt.name as benefit_type_name, bt.description as benefit_type_description,
                bt.value as benefit_value, bt.frequency as benefit_frequency,
                bc.name as benefit_category_name,
                assigned_by_user.full_name as assigned_by_name,
                removed_by_user.full_name as removed_by_name
         FROM employee_benefits eb
         JOIN users u ON eb.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         JOIN benefit_types bt ON eb.benefit_type_id = bt.id
         LEFT JOIN benefit_categories bc ON bt.category_id = bc.id
         LEFT JOIN users assigned_by_user ON eb.assigned_by = assigned_by_user.id
         LEFT JOIN users removed_by_user ON eb.removed_by = removed_by_user.id
         ORDER BY u.full_name, bt.name`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'All employee benefits retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllEmployeeBenefits:', error);
      return {
        success: false,
        message: 'Failed to retrieve employee benefits',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update employee benefit
   */
  async updateEmployeeBenefit(id: string, data: UpdateEmployeeBenefitRequest): Promise<EmployeeBenefitResponse> {
    try {
      const { is_active, removed_by, removal_reason } = data;

      // Get current employee benefit
      const currentBenefit = await query(
        'SELECT * FROM employee_benefits WHERE id = $1',
        [id]
      );

      if (currentBenefit.rows.length === 0) {
        return {
          success: false,
          message: 'Employee benefit not found',
          timestamp: new Date().toISOString()
        };
      }

      // Build update query
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramIndex = 1;

      if (is_active !== undefined) {
        updateFields.push(`is_active = $${paramIndex++}`);
        updateValues.push(is_active);
      }

      if (removed_by !== undefined) {
        updateFields.push(`removed_by = $${paramIndex++}`);
        updateValues.push(removed_by);
        updateFields.push(`removed_at = CURRENT_TIMESTAMP`);
      }

      if (removal_reason !== undefined) {
        updateFields.push(`removal_reason = $${paramIndex++}`);
        updateValues.push(removal_reason);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE employee_benefits 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee benefit updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateEmployeeBenefit:', error);
      return {
        success: false,
        message: 'Failed to update employee benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Initialize employee benefits for a new employee
   */
  async initializeEmployeeBenefitsForEmployee(user_id: string, assigned_by: string): Promise<EmployeeBenefitsResponse> {
    try {
      // Get all active benefit types
      const benefitTypesResult = await query(
        'SELECT * FROM benefit_types WHERE is_active = true ORDER BY name',
        []
      );

      const benefitTypes = benefitTypesResult.rows;
      const createdBenefits: EmployeeBenefit[] = [];

      // Create employee benefits for each benefit type
      for (const benefitType of benefitTypes) {
        // Check if benefit already exists
        const existingBenefit = await query(
          'SELECT id FROM employee_benefits WHERE user_id = $1 AND benefit_type_id = $2',
          [user_id, benefitType.id]
        );

        if (existingBenefit.rows.length === 0) {
          const benefitData: CreateEmployeeBenefitRequest = {
            user_id,
            benefit_type_id: benefitType.id,
            assigned_by
          };

          const result = await this.createEmployeeBenefit(benefitData);
          if (result.success && result.data) {
            createdBenefits.push(result.data);
          }
        }
      }

      return {
        success: true,
        data: createdBenefits,
        message: 'Employee benefits initialized successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in initializeEmployeeBenefitsForEmployee:', error);
      return {
        success: false,
        message: 'Failed to initialize employee benefits',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Initialize employee benefits for all active employees
   */
  async initializeEmployeeBenefitsForAllEmployees(assigned_by: string): Promise<EmployeeBenefitsResponse> {
    try {
      // Fetch all active employees
      const usersResult = await query(
        "SELECT id FROM users WHERE role = 'employee' AND is_active = true",
        []
      );

      // Fetch all active benefit types once
      const benefitTypesResult = await query(
        'SELECT id FROM benefit_types WHERE is_active = true ORDER BY name',
        []
      );

      const employees = usersResult.rows as { id: string }[];
      const benefitTypes = benefitTypesResult.rows as { id: string }[];

      const createdBenefits: EmployeeBenefit[] = [];

      for (const employee of employees) {
        for (const benefitType of benefitTypes) {
          // Skip if already exists
          const existing = await query(
            'SELECT id FROM employee_benefits WHERE user_id = $1 AND benefit_type_id = $2',
            [employee.id, benefitType.id]
          );

          if (existing.rows.length === 0) {
            const result = await this.createEmployeeBenefit({
              user_id: employee.id,
              benefit_type_id: benefitType.id,
              assigned_by
            });
            if (result.success && result.data) {
              createdBenefits.push(result.data);
            }
          }
        }
      }

      return {
        success: true,
        data: createdBenefits,
        message: 'Employee benefits initialized for all employees successfully',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error in initializeEmployeeBenefitsForAllEmployees:', error);
      return {
        success: false,
        message: 'Failed to initialize benefits for all employees',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Remove employee benefit
   */
  async removeEmployeeBenefit(id: string, removed_by: string, removal_reason?: string): Promise<EmployeeBenefitResponse> {
    try {
      const updateData: UpdateEmployeeBenefitRequest = {
        is_active: false,
        removed_by,
        removal_reason
      };

      return await this.updateEmployeeBenefit(id, updateData);

    } catch (error) {
      console.error('Error in removeEmployeeBenefit:', error);
      return {
        success: false,
        message: 'Failed to remove employee benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Activate employee benefit
   */
  async activateEmployeeBenefit(
    benefitId: string,
    activatedBy: string
  ): Promise<EmployeeBenefitResponse> {
    try {
      // Check if benefit exists
      const existingBenefit = await query(
        'SELECT * FROM employee_benefits WHERE id = $1',
        [benefitId]
      );

      if (existingBenefit.rows.length === 0) {
        return {
          success: false,
          message: 'Employee benefit not found',
          timestamp: new Date().toISOString()
        };
      }

      // Update benefit to active status
      const result = await query(
        `UPDATE employee_benefits 
         SET 
           is_active = true,
           assigned_by = $1,
           assigned_at = CURRENT_TIMESTAMP,
           removed_by = null,
           removed_at = null,
           removal_reason = null,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [activatedBy, benefitId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee benefit activated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in activateEmployeeBenefit:', error);
      return {
        success: false,
        message: 'Failed to activate employee benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Deactivate employee benefit
   */
  async deactivateEmployeeBenefit(
    benefitId: string,
    deactivatedBy: string,
    removalReason?: string
  ): Promise<EmployeeBenefitResponse> {
    try {
      // Check if benefit exists
      const existingBenefit = await query(
        'SELECT * FROM employee_benefits WHERE id = $1',
        [benefitId]
      );

      if (existingBenefit.rows.length === 0) {
        return {
          success: false,
          message: 'Employee benefit not found',
          timestamp: new Date().toISOString()
        };
      }

      // Update benefit to inactive status
      const result = await query(
        `UPDATE employee_benefits 
         SET 
           is_active = false,
           removed_by = $1,
           removed_at = CURRENT_TIMESTAMP,
           removal_reason = $2,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [deactivatedBy, removalReason || null, benefitId]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee benefit deactivated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in deactivateEmployeeBenefit:', error);
      return {
        success: false,
        message: 'Failed to deactivate employee benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Reactivate employee benefit
   */
  async reactivateEmployeeBenefit(id: string, reactivated_by: string): Promise<EmployeeBenefitResponse> {
    try {
      // Validate input
      if (!id || !reactivated_by) {
        return {
          success: false,
          message: 'Employee benefit ID and reactivated by user ID are required',
          timestamp: new Date().toISOString()
        };
      }

      // Check if employee benefit exists
      const existingBenefit = await query(
        'SELECT id, is_active FROM employee_benefits WHERE id = $1',
        [id]
      );

      if (existingBenefit.rows.length === 0) {
        return {
          success: false,
          message: 'Employee benefit not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if already active
      if (existingBenefit.rows[0].is_active) {
        return {
          success: false,
          message: 'Employee benefit is already active',
          timestamp: new Date().toISOString()
        };
      }

      // Reactivate employee benefit
      const result = await query(
        `UPDATE employee_benefits 
         SET is_active = true, 
             removed_by = NULL, 
             removed_at = NULL, 
             removal_reason = NULL,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [id]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee benefit reactivated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in reactivateEmployeeBenefit:', error);
      return {
        success: false,
        message: 'Failed to reactivate employee benefit',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Hard delete employee benefit
   */
  async hardDeleteEmployeeBenefit(id: string, deleted_by: string): Promise<EmployeeBenefitResponse> {
    try {
      // Validate input
      if (!id || !deleted_by) {
        return {
          success: false,
          message: 'Employee benefit ID and deleted by user ID are required',
          timestamp: new Date().toISOString()
        };
      }

      // Check if employee benefit exists
      const existingBenefit = await query(
        'SELECT id FROM employee_benefits WHERE id = $1',
        [id]
      );

      if (existingBenefit.rows.length === 0) {
        return {
          success: false,
          message: 'Employee benefit not found',
          timestamp: new Date().toISOString()
        };
      }

      // Hard delete employee benefit (permanent removal)
      const result = await query(
        'DELETE FROM employee_benefits WHERE id = $1 RETURNING *',
        [id]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee benefit permanently deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in hardDeleteEmployeeBenefit:', error);
      return {
        success: false,
        message: 'Failed to permanently delete employee benefit',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const employeeBenefitService = new EmployeeBenefitService();
