/**
 * Employee Leave Balance Service
 * 
 * This service handles employee leave balance management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  EmployeeLeaveBalance, 
  CreateEmployeeLeaveBalanceRequest, 
  UpdateEmployeeLeaveBalanceRequest,
  EmployeeLeaveBalanceResponse,
  EmployeeLeaveBalancesResponse
} from '../types/leave';
import { CustomError } from '../utils/errors';

export class EmployeeLeaveBalanceService {
  /**
   * Create employee leave balance
   */
  async createEmployeeLeaveBalance(data: CreateEmployeeLeaveBalanceRequest): Promise<EmployeeLeaveBalanceResponse> {
    try {
      const { user_id, leave_type_id, remaining_days, is_unlimited, year } = data;

      // Validate input
      if (!user_id || !leave_type_id || !year) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate leave balance rules
      if (!is_unlimited && remaining_days !== undefined && remaining_days < 0) {
        return {
          success: false,
          message: 'Remaining days cannot be negative',
          timestamp: new Date().toISOString()
        };
      }

      // Validate that the leave balance configuration matches the leave type
      const leaveTypeResult = await query(
        'SELECT is_unlimited, default_days, is_gender_specific, applicable_gender FROM leave_types WHERE id = $1',
        [leave_type_id]
      );

      if (leaveTypeResult.rows.length === 0) {
        return {
          success: false,
          message: 'Leave type not found',
          timestamp: new Date().toISOString()
        };
      }

      const leaveType = leaveTypeResult.rows[0];

      // Check if leave type is gender-specific and validate employee gender
      if (leaveType.is_gender_specific) {
        const userResult = await query(
          'SELECT gender FROM users WHERE id = $1',
          [user_id]
        );

        if (userResult.rows.length === 0) {
          return {
            success: false,
            message: 'Employee not found',
            timestamp: new Date().toISOString()
          };
        }

        const userGender = userResult.rows[0].gender;
        if (userGender !== leaveType.applicable_gender) {
          return {
            success: false,
            message: `This leave type is only available for ${leaveType.applicable_gender} employees. The selected employee is ${userGender}.`,
            timestamp: new Date().toISOString()
          };
        }
      }
      
      // Ensure the balance configuration matches the leave type
      if (leaveType.is_unlimited !== is_unlimited) {
        return {
          success: false,
          message: 'Leave balance unlimited setting must match the leave type configuration',
          timestamp: new Date().toISOString()
        };
      }

      if (!is_unlimited && leaveType.default_days !== remaining_days) {
        return {
          success: false,
          message: 'Leave balance remaining days must match the leave type default days',
          timestamp: new Date().toISOString()
        };
      }

      // Check if leave balance already exists for this user, leave type, and year
      const existingBalance = await query(
        'SELECT id FROM employee_leave_balances WHERE user_id = $1 AND leave_type_id = $2 AND year = $3',
        [user_id, leave_type_id, year]
      );

      if (existingBalance.rows.length > 0) {
        return {
          success: false,
          message: 'Leave balance already exists for this user, leave type, and year',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new leave balance
      const result = await query(
        `INSERT INTO employee_leave_balances (
          user_id, leave_type_id, remaining_days, is_unlimited, year
        ) VALUES ($1, $2, $3, $4, $5)
        RETURNING *`,
        [user_id, leave_type_id, remaining_days || 0, is_unlimited, year]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee leave balance created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createEmployeeLeaveBalance:', error);
      return {
        success: false,
        message: 'Failed to create employee leave balance',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get employee leave balance by ID
   */
  async getEmployeeLeaveBalanceById(id: string): Promise<EmployeeLeaveBalanceResponse> {
    try {
      const result = await query(
        'SELECT * FROM employee_leave_balances WHERE id = $1',
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Employee leave balance not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee leave balance retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getEmployeeLeaveBalanceById:', error);
      return {
        success: false,
        message: 'Failed to retrieve employee leave balance',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get leave balances for a specific user
   */
  async getLeaveBalancesByUser(user_id: string, year?: number): Promise<EmployeeLeaveBalancesResponse> {
    try {
      let queryText = `
        SELECT elb.*, lt.name as leave_type_name, lt.description as leave_type_description,
               lt.is_unlimited as leave_type_is_unlimited, lt.default_days as leave_type_default_days
        FROM employee_leave_balances elb
        JOIN leave_types lt ON elb.leave_type_id = lt.id
        WHERE elb.user_id = $1
      `;
      const queryParams: any[] = [user_id];

      if (year) {
        queryText += ' AND elb.year = $2';
        queryParams.push(year);
      }

      queryText += ' ORDER BY lt.name';

      const result = await query(queryText, queryParams);

      return {
        success: true,
        data: result.rows,
        message: 'Employee leave balances retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getLeaveBalancesByUser:', error);
      return {
        success: false,
        message: 'Failed to retrieve employee leave balances',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all employee leave balances
   */
  async getAllEmployeeLeaveBalances(year?: number): Promise<EmployeeLeaveBalancesResponse> {
    try {
      let queryText = `
        SELECT elb.*, u.full_name as employee_name, u.employee_id, d.name as department_name,
               lt.name as leave_type_name, lt.description as leave_type_description
        FROM employee_leave_balances elb
        JOIN users u ON elb.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        JOIN leave_types lt ON elb.leave_type_id = lt.id
        WHERE 1=1
      `;
      const queryParams: any[] = [];

      if (year) {
        queryText += ' AND elb.year = $1';
        queryParams.push(year);
      }

      queryText += ' ORDER BY u.full_name, lt.name';

      const result = await query(queryText, queryParams);

      return {
        success: true,
        data: result.rows,
        message: 'All employee leave balances retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllEmployeeLeaveBalances:', error);
      return {
        success: false,
        message: 'Failed to retrieve employee leave balances',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update employee leave balance
   */
  async updateEmployeeLeaveBalance(id: string, data: UpdateEmployeeLeaveBalanceRequest): Promise<EmployeeLeaveBalanceResponse> {
    try {
      const { remaining_days, is_unlimited } = data;

      // Get current leave balance
      const currentBalance = await query(
        'SELECT * FROM employee_leave_balances WHERE id = $1',
        [id]
      );

      if (currentBalance.rows.length === 0) {
        return {
          success: false,
          message: 'Employee leave balance not found',
          timestamp: new Date().toISOString()
        };
      }

      // Validate leave balance rules
      if (is_unlimited !== undefined && !is_unlimited && remaining_days !== undefined && remaining_days < 0) {
        return {
          success: false,
          message: 'Remaining days cannot be negative',
          timestamp: new Date().toISOString()
        };
      }

      // Validate that the leave balance configuration matches the leave type
      const leaveTypeResult = await query(
        'SELECT is_unlimited, default_days, is_gender_specific, applicable_gender FROM leave_types WHERE id = $1',
        [currentBalance.rows[0].leave_type_id]
      );

      if (leaveTypeResult.rows.length === 0) {
        return {
          success: false,
          message: 'Leave type not found',
          timestamp: new Date().toISOString()
        };
      }

      const leaveType = leaveTypeResult.rows[0];

      // Check if leave type is gender-specific and validate employee gender
      if (leaveType.is_gender_specific) {
        const userResult = await query(
          'SELECT gender FROM users WHERE id = $1',
          [currentBalance.rows[0].user_id]
        );

        if (userResult.rows.length === 0) {
          return {
            success: false,
            message: 'Employee not found',
            timestamp: new Date().toISOString()
          };
        }

        const userGender = userResult.rows[0].gender;
        if (userGender !== leaveType.applicable_gender) {
          return {
            success: false,
            message: `This leave type is only available for ${leaveType.applicable_gender} employees. The selected employee is ${userGender}.`,
            timestamp: new Date().toISOString()
          };
        }
      }
      
      // Ensure the balance configuration matches the leave type
      if (is_unlimited !== undefined && leaveType.is_unlimited !== is_unlimited) {
        return {
          success: false,
          message: 'Leave balance unlimited setting must match the leave type configuration',
          timestamp: new Date().toISOString()
        };
      }

      if (remaining_days !== undefined && !leaveType.is_unlimited && leaveType.default_days !== remaining_days) {
        return {
          success: false,
          message: 'Leave balance remaining days must match the leave type default days',
          timestamp: new Date().toISOString()
        };
      }

      // Build update query
      const updateFields: string[] = [];
      const updateValues: any[] = [];
      let paramIndex = 1;

      if (remaining_days !== undefined) {
        updateFields.push(`remaining_days = $${paramIndex++}`);
        updateValues.push(remaining_days);
      }
      if (is_unlimited !== undefined) {
        updateFields.push(`is_unlimited = $${paramIndex++}`);
        updateValues.push(is_unlimited);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE employee_leave_balances 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Employee leave balance updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateEmployeeLeaveBalance:', error);
      return {
        success: false,
        message: 'Failed to update employee leave balance',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Initialize leave balances for a new employee
   */
  async initializeLeaveBalancesForEmployee(user_id: string, year: number): Promise<EmployeeLeaveBalancesResponse> {
    try {
      // Get all leave types
      const leaveTypesResult = await query(
        'SELECT * FROM leave_types ORDER BY name',
        []
      );

      const leaveTypes = leaveTypesResult.rows;
      const createdBalances: EmployeeLeaveBalance[] = [];

      // Create leave balances for each leave type
      for (const leaveType of leaveTypes) {
        // Check if balance already exists
        const existingBalance = await query(
          'SELECT id FROM employee_leave_balances WHERE user_id = $1 AND leave_type_id = $2 AND year = $3',
          [user_id, leaveType.id, year]
        );

        if (existingBalance.rows.length === 0) {
          const balanceData: CreateEmployeeLeaveBalanceRequest = {
            user_id,
            leave_type_id: leaveType.id,
            remaining_days: leaveType.is_unlimited ? 0 : leaveType.default_days,
            is_unlimited: leaveType.is_unlimited,
            year
          };

          const result = await this.createEmployeeLeaveBalance(balanceData);
          if (result.success && result.data) {
            createdBalances.push(result.data);
          }
        }
      }

      return {
        success: true,
        data: createdBalances,
        message: 'Leave balances initialized successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in initializeLeaveBalancesForEmployee:', error);
      return {
        success: false,
        message: 'Failed to initialize leave balances',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update leave balance after leave request approval
   */
  async updateLeaveBalanceAfterApproval(user_id: string, leave_type_id: string, days_used: number, year: number): Promise<EmployeeLeaveBalanceResponse> {
    try {
      // Get current leave balance
      const currentBalance = await query(
        'SELECT * FROM employee_leave_balances WHERE user_id = $1 AND leave_type_id = $2 AND year = $3',
        [user_id, leave_type_id, year]
      );

      if (currentBalance.rows.length === 0) {
        return {
          success: false,
          message: 'Employee leave balance not found',
          timestamp: new Date().toISOString()
        };
      }

      const balance = currentBalance.rows[0];

      // Check if leave type is unlimited
      if (balance.is_unlimited) {
        return {
          success: true,
          data: balance,
          message: 'Leave balance updated (unlimited leave type)',
          timestamp: new Date().toISOString()
        };
      }

      // Check if sufficient balance
      if (balance.remaining_days < days_used) {
        return {
          success: false,
          message: 'Insufficient leave balance',
          timestamp: new Date().toISOString()
        };
      }

      // Update leave balance
      const newRemainingDays = balance.remaining_days - days_used;

      const result = await query(
        `UPDATE employee_leave_balances 
         SET remaining_days = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [newRemainingDays, balance.id]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave balance updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateLeaveBalanceAfterApproval:', error);
      return {
        success: false,
        message: 'Failed to update leave balance',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Soft delete employee leave balance (mark as inactive)
   */
  async softDeleteEmployeeLeaveBalance(id: string, deleted_by: string, deletion_reason?: string): Promise<EmployeeLeaveBalanceResponse> {
    try {
      // Validate input
      if (!id || !deleted_by) {
        return {
          success: false,
          message: 'Leave balance ID and deleted by user ID are required',
          timestamp: new Date().toISOString()
        };
      }

      // Check if leave balance exists
      const existingBalance = await query(
        'SELECT id, user_id, leave_type_id FROM employee_leave_balances WHERE id = $1',
        [id]
      );

      if (existingBalance.rows.length === 0) {
        return {
          success: false,
          message: 'Leave balance not found',
          timestamp: new Date().toISOString()
        };
      }

      // Soft delete leave balance (mark as inactive)
      const result = await query(
        'UPDATE employee_leave_balances SET is_active = FALSE, deleted_by = $1, deleted_at = CURRENT_TIMESTAMP, deletion_reason = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *',
        [deleted_by, deletion_reason, id]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave balance deactivated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in softDeleteEmployeeLeaveBalance:', error);
      return {
        success: false,
        message: 'Failed to deactivate leave balance',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Hard delete employee leave balance (permanent removal)
   */
  async hardDeleteEmployeeLeaveBalance(id: string, deleted_by: string): Promise<EmployeeLeaveBalanceResponse> {
    try {
      // Validate input
      if (!id || !deleted_by) {
        return {
          success: false,
          message: 'Leave balance ID and deleted by user ID are required',
          timestamp: new Date().toISOString()
        };
      }

      // Check if leave balance exists
      const existingBalance = await query(
        'SELECT id FROM employee_leave_balances WHERE id = $1',
        [id]
      );

      if (existingBalance.rows.length === 0) {
        return {
          success: false,
          message: 'Leave balance not found',
          timestamp: new Date().toISOString()
        };
      }

      // Hard delete leave balance (permanent removal)
      const result = await query(
        'DELETE FROM employee_leave_balances WHERE id = $1 RETURNING *',
        [id]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave balance permanently deleted successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in hardDeleteEmployeeLeaveBalance:', error);
      return {
        success: false,
        message: 'Failed to permanently delete leave balance',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Reactivate employee leave balance
   */
  async reactivateEmployeeLeaveBalance(id: string, reactivated_by: string): Promise<EmployeeLeaveBalanceResponse> {
    try {
      // Validate input
      if (!id || !reactivated_by) {
        return {
          success: false,
          message: 'Leave balance ID and reactivated by user ID are required',
          timestamp: new Date().toISOString()
        };
      }

      // Check if leave balance exists and is inactive
      const existingBalance = await query(
        'SELECT id, user_id, leave_type_id FROM employee_leave_balances WHERE id = $1 AND is_active = FALSE',
        [id]
      );

      if (existingBalance.rows.length === 0) {
        return {
          success: false,
          message: 'Inactive leave balance not found',
          timestamp: new Date().toISOString()
        };
      }

      // Reactivate leave balance
      const result = await query(
        'UPDATE employee_leave_balances SET is_active = TRUE, reactivated_by = $1, reactivated_at = CURRENT_TIMESTAMP, deleted_by = NULL, deleted_at = NULL, deletion_reason = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        [reactivated_by, id]
      );

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave balance reactivated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in reactivateEmployeeLeaveBalance:', error);
      return {
        success: false,
        message: 'Failed to reactivate leave balance',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const employeeLeaveBalanceService = new EmployeeLeaveBalanceService();
