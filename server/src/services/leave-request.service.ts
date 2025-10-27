/**
 * Leave Request Service
 * 
 * This service handles leave request management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  LeaveRequest, 
  CreateLeaveRequestRequest, 
  UpdateLeaveRequestRequest,
  LeaveRequestResponse,
  LeaveRequestsResponse
} from '../types/leave';
import { CustomError } from '../utils/errors';
import { employeeLeaveBalanceService } from './employee-leave-balance.service';
import { notificationService } from './notification.service';

export class LeaveRequestService {
  /**
   * Create leave request
   */
  async createLeaveRequest(data: CreateLeaveRequestRequest): Promise<LeaveRequestResponse> {
    try {
      const { user_id, leave_type_id, start_date, end_date, reason } = data;

      // Validate input
      if (!user_id || !leave_type_id || !start_date || !end_date || !reason) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(start_date) || !dateRegex.test(end_date)) {
        return {
          success: false,
          message: 'Dates must be in YYYY-MM-DD format',
          timestamp: new Date().toISOString()
        };
      }

      // Validate date range
      // Create dates explicitly to avoid timezone issues
      const startDate = new Date(start_date + 'T12:00:00.000Z');
      const endDate = new Date(end_date + 'T12:00:00.000Z');

      if (startDate > endDate) {
        return {
          success: false,
          message: 'Start date cannot be after end date',
          timestamp: new Date().toISOString()
        };
      }

      // Check if leave type exists
      const leaveTypeResult = await query(
        'SELECT * FROM leave_types WHERE id = $1',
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

      // Check if user can request this leave type (gender-specific validation)
      if (leaveType.is_gender_specific) {
        const userResult = await query(
          'SELECT * FROM users WHERE id = $1',
          [user_id]
        );

        if (userResult.rows.length === 0) {
          return {
            success: false,
            message: 'User not found',
            timestamp: new Date().toISOString()
          };
        }

        const user = userResult.rows[0];
        if (user.gender !== leaveType.applicable_gender) {
          return {
            success: false,
            message: `This leave type is only available for ${leaveType.applicable_gender} employees`,
            timestamp: new Date().toISOString()
          };
        }
      }

      // Check advance notice requirement (1 week, except sick leave)
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Check if this is sick leave or emergency leave (unlimited leave types that allow short notice)
      const isSickLeave = leaveType.is_unlimited && leaveType.name.toLowerCase().includes('sick');
      const isEmergencyLeave = leaveType.name.toLowerCase().includes('emergency');
      
      // Both sick leave and emergency leave can be requested without 1 week advance notice
      const allowsShortNotice = isSickLeave || isEmergencyLeave;
      
      if (!allowsShortNotice) {
        // Check if request is for future dates
        // Use date string comparison to avoid timezone issues
        const todayString = today.toISOString().split('T')[0];
        const startDateString = startDate.toISOString().split('T')[0];
        
        if (startDateString < todayString) {
          return {
            success: false,
            message: 'Leave requests cannot be made for past dates',
            timestamp: new Date().toISOString()
          };
        }
        
        // Check advance notice requirement (1 week) for non-emergency leave
        const oneWeekFromNow = new Date();
        oneWeekFromNow.setDate(oneWeekFromNow.getDate() + 7);
        
        if (startDate < oneWeekFromNow) {
          return {
            success: false,
            message: 'Leave requests require 1 week advance notice (except emergency and sick leave)',
            timestamp: new Date().toISOString()
          };
        }
      } else {
        // For sick leave and emergency leave, allow same-day requests but not past dates
        // Use date string comparison to avoid timezone issues
        const todayString = today.toISOString().split('T')[0];
        const startDateString = startDate.toISOString().split('T')[0];
        
        if (startDateString < todayString) {
          const leaveTypeName = isSickLeave ? 'Sick' : 'Emergency';
          return {
            success: false,
            message: `${leaveTypeName} leave requests cannot be made for past dates`,
            timestamp: new Date().toISOString()
          };
        }
      }

      // Calculate total days (excluding weekends)
      const totalDays = this.calculateWorkingDays(startDate, endDate);

      if (totalDays <= 0) {
        return {
          success: false,
          message: 'No working days in the specified date range',
          timestamp: new Date().toISOString()
        };
      }

      // Check for overlapping leave requests
      const overlappingRequests = await query(
        `SELECT id FROM leave_requests 
         WHERE user_id = $1 AND status NOT IN ('denied_department_head', 'denied_hr')
         AND (
           (start_date <= $2 AND end_date >= $2) OR
           (start_date <= $3 AND end_date >= $3) OR
           (start_date >= $2 AND end_date <= $3)
         )`,
        [user_id, start_date, end_date]
      );

      if (overlappingRequests.rows.length > 0) {
        return {
          success: false,
          message: 'Overlapping leave request exists for the specified date range',
          timestamp: new Date().toISOString()
        };
      }

      // Check leave balance (only for limited leave types)
      if (!leaveType.is_unlimited) {
        const currentYear = new Date().getFullYear();
        const leaveBalanceResult = await employeeLeaveBalanceService.getLeaveBalancesByUser(user_id, currentYear);

        if (leaveBalanceResult.success && leaveBalanceResult.data) {
          const leaveBalance = leaveBalanceResult.data.find(balance => balance.leave_type_id === leave_type_id);
          
          if (leaveBalance && leaveBalance.remaining_days < totalDays) {
            return {
              success: false,
              message: 'Insufficient leave balance',
              timestamp: new Date().toISOString()
            };
          }
        }
      }

      // Insert new leave request
      const result = await query(
        `INSERT INTO leave_requests (
          user_id, leave_type_id, start_date, end_date, total_days, reason, status,
          department_head_approved_by, department_head_approved_at, department_head_comments,
          hr_approved_by, hr_approved_at, hr_comments
        ) VALUES ($1, $2, $3, $4, $5, $6, 'pending_department_head', $7, $8, $9, $10, $11, $12)
        RETURNING *`,
        [
          user_id, 
          leave_type_id, 
          start_date, 
          end_date, 
          totalDays, 
          reason,
          null, // department_head_approved_by (will be set during approval)
          null, // department_head_approved_at (will be set during approval)
          null, // department_head_comments (will be set during approval)
          null, // hr_approved_by (will be set during approval)
          null, // hr_approved_at (will be set during approval)
          null  // hr_comments (will be set during approval)
        ]
      );

      // Send notification to department head
      await notificationService.sendLeaveRequestNotification(result.rows[0]);

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave request created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createLeaveRequest:', error);
      return {
        success: false,
        message: 'Failed to create leave request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update leave request (approval/denial)
   */
  async updateLeaveRequest(id: string, data: UpdateLeaveRequestRequest): Promise<LeaveRequestResponse> {
    try {
      const { status, approved_by, comments } = data;

      // Validate input
      if (!status || !approved_by) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate status
      if (!['approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr'].includes(status)) {
        return {
          success: false,
          message: 'Invalid status',
          timestamp: new Date().toISOString()
        };
      }

      // Get current leave request
      const currentRequest = await query(
        'SELECT * FROM leave_requests WHERE id = $1',
        [id]
      );

      if (currentRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Leave request not found',
          timestamp: new Date().toISOString()
        };
      }

      const leaveRequest = currentRequest.rows[0];

      // Check if request can be updated
      if (leaveRequest.status === 'approved_hr' || leaveRequest.status === 'denied_hr') {
        return {
          success: false,
          message: 'Leave request has already been processed by HR',
          timestamp: new Date().toISOString()
        };
      }

      // Build update query based on status
      let updateFields: string[] = [];
      let updateValues: any[] = [];
      let paramIndex = 1;

      if (status === 'approved_department_head' || status === 'denied_department_head') {
        updateFields.push(`status = $${paramIndex++}`);
        updateValues.push(status);
        updateFields.push(`department_head_approved_by = $${paramIndex++}`);
        updateValues.push(approved_by);
        updateFields.push(`department_head_approved_at = CURRENT_TIMESTAMP`);
        if (comments) {
          updateFields.push(`department_head_comments = $${paramIndex++}`);
          updateValues.push(comments);
        }
      } else if (status === 'approved_hr' || status === 'denied_hr') {
        // Check if department head has approved
        if (leaveRequest.status !== 'approved_department_head') {
          return {
            success: false,
            message: 'Department head must approve before HR can process',
            timestamp: new Date().toISOString()
          };
        }

        updateFields.push(`status = $${paramIndex++}`);
        updateValues.push(status);
        updateFields.push(`hr_approved_by = $${paramIndex++}`);
        updateValues.push(approved_by);
        updateFields.push(`hr_approved_at = CURRENT_TIMESTAMP`);
        if (comments) {
          updateFields.push(`hr_comments = $${paramIndex++}`);
          updateValues.push(comments);
        }
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      updateValues.push(id);

      const result = await query(
        `UPDATE leave_requests 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex}
         RETURNING *`,
        updateValues
      );

      // If approved by HR, update leave balance and create attendance records
      if (status === 'approved_hr') {
        await this.processApprovedLeaveRequest(result.rows[0]);
        // Send approval notification to employee
        await notificationService.sendApprovalNotification(result.rows[0]);
      } else if (status === 'denied_hr') {
        // Send denial notification to employee
        await notificationService.sendDenialNotification(result.rows[0]);
      } else if (status === 'approved_department_head') {
        // Send notification to HR for review
        await notificationService.sendHRReviewNotification(result.rows[0]);
      } else if (status === 'denied_department_head') {
        // Send denial notification to employee
        await notificationService.sendDenialNotification(result.rows[0]);
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave request updated successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateLeaveRequest:', error);
      return {
        success: false,
        message: 'Failed to update leave request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Process approved leave request
   */
  private async processApprovedLeaveRequest(leaveRequest: LeaveRequest): Promise<void> {
    try {
      // Update leave balance
      const currentYear = new Date().getFullYear();
      await employeeLeaveBalanceService.updateLeaveBalanceAfterApproval(
        leaveRequest.user_id,
        leaveRequest.leave_type_id,
        leaveRequest.total_days,
        currentYear
      );

      // Create attendance records for leave days
      await this.createAttendanceRecordsForLeave(leaveRequest);

    } catch (error) {
      console.error('Error in processApprovedLeaveRequest:', error);
      throw error;
    }
  }

  /**
   * Create attendance records for leave days
   */
  private async createAttendanceRecordsForLeave(leaveRequest: LeaveRequest): Promise<void> {
    try {
      // Get leave type name
      const leaveTypeResult = await query(
        'SELECT name FROM leave_types WHERE id = $1',
        [leaveRequest.leave_type_id]
      );
      
      if (leaveTypeResult.rows.length === 0) {
        throw new Error(`Leave type not found: ${leaveRequest.leave_type_id}`);
      }
      
      const leaveTypeName = leaveTypeResult.rows[0].name;
      
      const startDate = new Date(leaveRequest.start_date);
      const endDate = new Date(leaveRequest.end_date);
      const currentDate = new Date(startDate);

      while (currentDate <= endDate) {
        // Skip weekends
        if (currentDate.getDay() !== 0 && currentDate.getDay() !== 6) {
          const dateString = currentDate.toISOString().split('T')[0];

          // Check if attendance record already exists
          const existingRecord = await query(
            'SELECT id FROM attendance_records WHERE user_id = $1 AND date = $2',
            [leaveRequest.user_id, dateString]
          );

          if (existingRecord.rows.length === 0) {
            // Create attendance record for leave day
            await query(
              `INSERT INTO attendance_records (
                user_id, date, status, leave_request_id, leave_type_name,
                morning_hours_worked, morning_late_deduction_hours,
                afternoon_hours_worked, afternoon_late_deduction_hours,
                total_hours_worked, total_late_deduction_hours, notes
              ) VALUES ($1, $2, 'on_leave', $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
              [
                leaveRequest.user_id, 
                dateString, 
                leaveRequest.id, 
                leaveTypeName, // Fixed: Use leave type name instead of ID
                4, // morning_hours_worked (4 hours for leave - max allowed)
                0, // morning_late_deduction_hours (no deduction for leave)
                4, // afternoon_hours_worked (4 hours for leave - max allowed)
                0, // afternoon_late_deduction_hours (no deduction for leave)
                8, // total_hours_worked (8 hours for leave)
                0, // total_late_deduction_hours (no deduction for leave)
                `Leave: ${leaveTypeName}` // Fixed: Use leave type name in notes
              ]
            );
          }
        }

        currentDate.setDate(currentDate.getDate() + 1);
      }

    } catch (error) {
      console.error('Error in createAttendanceRecordsForLeave:', error);
      throw error;
    }
  }

  /**
   * Get leave request by ID
   */
  async getLeaveRequestById(id: string): Promise<LeaveRequestResponse> {
    try {
      const result = await query(
        `SELECT lr.*, u.full_name, u.employee_id, d.name as department_name,
                lt.name as leave_type_name, lt.description as leave_type_description,
                dh.full_name as department_head_name, hr.full_name as hr_approver_name
         FROM leave_requests lr
         JOIN users u ON lr.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         JOIN leave_types lt ON lr.leave_type_id = lt.id
         LEFT JOIN users dh ON lr.department_head_approved_by = dh.id
         LEFT JOIN users hr ON lr.hr_approved_by = hr.id
         WHERE lr.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Leave request not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Leave request retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getLeaveRequestById:', error);
      return {
        success: false,
        message: 'Failed to retrieve leave request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get leave requests for a specific user
   */
  async getLeaveRequestsByUser(user_id: string, start_date?: string, end_date?: string): Promise<LeaveRequestsResponse> {
    try {
      let queryText = `
        SELECT lr.*, u.full_name, u.employee_id, d.name as department_name,
               lt.name as leave_type_name, lt.description as leave_type_description,
               dh.full_name as department_head_name, hr.full_name as hr_approver_name
        FROM leave_requests lr
        JOIN users u ON lr.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        JOIN leave_types lt ON lr.leave_type_id = lt.id
        LEFT JOIN users dh ON lr.department_head_approved_by = dh.id
        LEFT JOIN users hr ON lr.hr_approved_by = hr.id
        WHERE lr.user_id = $1
      `;
      const queryParams: any[] = [user_id];

      if (start_date && end_date) {
        queryText += ' AND lr.start_date BETWEEN $2 AND $3';
        queryParams.push(start_date, end_date);
      }

      queryText += ' ORDER BY lr.created_at DESC';

      const result = await query(queryText, queryParams);

      return {
        success: true,
        data: result.rows,
        message: 'Leave requests retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getLeaveRequestsByUser:', error);
      return {
        success: false,
        message: 'Failed to retrieve leave requests',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all leave requests (for HR and Department Heads)
   */
  async getAllLeaveRequests(start_date?: string, end_date?: string): Promise<LeaveRequestsResponse> {
    try {
      let queryText = `
        SELECT lr.*, u.full_name, u.employee_id, d.name as department_name,
               lt.name as leave_type_name, lt.description as leave_type_description,
               dh.full_name as department_head_name, hr.full_name as hr_approver_name
        FROM leave_requests lr
        JOIN users u ON lr.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        JOIN leave_types lt ON lr.leave_type_id = lt.id
        LEFT JOIN users dh ON lr.department_head_approved_by = dh.id
        LEFT JOIN users hr ON lr.hr_approved_by = hr.id
        WHERE 1=1
      `;
      const queryParams: any[] = [];

      if (start_date && end_date) {
        queryText += ' AND lr.start_date BETWEEN $1 AND $2';
        queryParams.push(start_date, end_date);
      }

      queryText += ' ORDER BY lr.created_at DESC';

      const result = await query(queryText, queryParams);

      return {
        success: true,
        data: result.rows,
        message: 'All leave requests retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllLeaveRequests:', error);
      return {
        success: false,
        message: 'Failed to retrieve leave requests',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get pending leave requests
   */
  async getPendingLeaveRequests(): Promise<LeaveRequestsResponse> {
    try {
      const result = await query(
        `SELECT lr.*, u.full_name, u.employee_id, d.name as department_name,
                lt.name as leave_type_name, lt.description as leave_type_description
         FROM leave_requests lr
         JOIN users u ON lr.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         JOIN leave_types lt ON lr.leave_type_id = lt.id
         WHERE lr.status IN ('pending_department_head', 'approved_department_head')
         ORDER BY lr.created_at ASC`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Pending leave requests retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPendingLeaveRequests:', error);
      return {
        success: false,
        message: 'Failed to retrieve pending leave requests',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Calculate working days between two dates (excluding weekends)
   */
  private calculateWorkingDays(startDate: Date, endDate: Date): number {
    // Convert to date strings to avoid timezone issues
    const startStr = startDate.toISOString().split('T')[0];
    const endStr = endDate.toISOString().split('T')[0];
    
    // If same date, check if it's a weekday
    if (startStr === endStr) {
      const dayOfWeek = startDate.getDay();
      return (dayOfWeek >= 1 && dayOfWeek <= 5) ? 1 : 0; // Monday = 1, Friday = 5
    }
    
    let count = 0;
    const currentDate = new Date(startDate);
    const endDateCopy = new Date(endDate);
    
    // Set time to noon to avoid timezone issues
    currentDate.setHours(12, 0, 0, 0);
    endDateCopy.setHours(12, 0, 0, 0);

    while (currentDate <= endDateCopy) {
      // Skip weekends (0 = Sunday, 6 = Saturday)
      if (currentDate.getDay() !== 0 && currentDate.getDay() !== 6) {
        count++;
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return count;
  }

  /**
   * Approve leave request by department head
   */
  async approveByDepartmentHead(
    requestId: string,
    approvedBy: string,
    comments?: string
  ): Promise<LeaveRequestResponse> {
    try {
      // Check if request exists and is pending department head approval
      const existingRequest = await query(
        'SELECT * FROM leave_requests WHERE id = $1 AND status = $2',
        [requestId, 'pending_department_head']
      );

      if (existingRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Leave request not found or not pending department head approval',
          timestamp: new Date().toISOString()
        };
      }

      // Update leave request with department head approval
      const result = await query(
        `UPDATE leave_requests 
         SET 
           status = 'approved_department_head',
           department_head_approved_by = $1,
           department_head_approved_at = CURRENT_TIMESTAMP,
           department_head_comments = $2,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [approvedBy, comments || null, requestId]
      );

      const updatedRequest = result.rows[0];

      // Send notification to HR for final review (don't send approval notification yet)
      await notificationService.sendHRReviewNotification(updatedRequest);

      return {
        success: true,
        data: updatedRequest,
        message: 'Leave request approved by department head',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in approveByDepartmentHead:', error);
      return {
        success: false,
        message: 'Failed to approve leave request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Approve leave request by HR
   */
  async approveByHR(
    requestId: string,
    approvedBy: string,
    comments?: string
  ): Promise<LeaveRequestResponse> {
    try {
      console.log('Service approveByHR called with:', { requestId, approvedBy, comments });
      
      // Check if request exists
      const checkRequest = await query(
        'SELECT * FROM leave_requests WHERE id = $1',
        [requestId]
      );

      console.log('Database query result:', checkRequest.rows.length > 0 ? checkRequest.rows[0] : 'No rows found');

      if (checkRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Leave request not found',
          timestamp: new Date().toISOString()
        };
      }

      const existingRequest = checkRequest.rows[0];
      console.log('Existing request status:', existingRequest.status);

      // Check if already approved by HR
      if (existingRequest.status === 'approved_hr') {
        return {
          success: false,
          message: 'Leave request has already been approved by HR',
          timestamp: new Date().toISOString()
        };
      }

      // Check if denied by department head
      if (existingRequest.status === 'denied_department_head') {
        return {
          success: false,
          message: 'Cannot approve leave request that was denied by department head',
          timestamp: new Date().toISOString()
        };
      }

      // Check if approved by department head
      if (existingRequest.status !== 'approved_department_head') {
        return {
          success: false,
          message: `Leave request must be approved by department head first. Current status: ${existingRequest.status}`,
          timestamp: new Date().toISOString()
        };
      }

      // Update leave request with HR approval
      const result = await query(
        `UPDATE leave_requests 
         SET 
           status = 'approved_hr',
           hr_approved_by = $1,
           hr_approved_at = CURRENT_TIMESTAMP,
           hr_comments = $2,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [approvedBy, comments || null, requestId]
      );

      const updatedRequest = result.rows[0];

      // Create attendance records for approved leave
      await this.createAttendanceRecordsForLeave(updatedRequest);

      // Send approval notification to employee
      await notificationService.sendApprovalNotification(updatedRequest);

      return {
        success: true,
        data: updatedRequest,
        message: 'Leave request approved by HR',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in approveByHR:', error);
      return {
        success: false,
        message: 'Failed to approve leave request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Deny leave request by department head
   */
  async denyByDepartmentHead(
    requestId: string,
    deniedBy: string,
    comments?: string
  ): Promise<LeaveRequestResponse> {
    try {
      // Check if request exists and is pending department head approval
      const existingRequest = await query(
        'SELECT * FROM leave_requests WHERE id = $1 AND status = $2',
        [requestId, 'pending_department_head']
      );

      if (existingRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Leave request not found or not pending department head approval',
          timestamp: new Date().toISOString()
        };
      }

      // Update leave request with department head denial
      const result = await query(
        `UPDATE leave_requests 
         SET 
           status = 'denied_department_head',
           department_head_approved_by = $1,
           department_head_approved_at = CURRENT_TIMESTAMP,
           department_head_comments = $2,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [deniedBy, comments || null, requestId]
      );

      const updatedRequest = result.rows[0];

      // Send denial notification to employee
      await notificationService.sendDenialNotification(updatedRequest);

      return {
        success: true,
        data: updatedRequest,
        message: 'Leave request denied by department head',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in denyByDepartmentHead:', error);
      return {
        success: false,
        message: 'Failed to deny leave request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Deny leave request by HR
   */
  async denyByHR(
    requestId: string,
    deniedBy: string,
    comments?: string
  ): Promise<LeaveRequestResponse> {
    try {
      // Check if request exists and is approved by department head
      const existingRequest = await query(
        'SELECT * FROM leave_requests WHERE id = $1 AND status = $2',
        [requestId, 'approved_department_head']
      );

      if (existingRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Leave request not found or not approved by department head',
          timestamp: new Date().toISOString()
        };
      }

      // Update leave request with HR denial
      const result = await query(
        `UPDATE leave_requests 
         SET 
           status = 'denied_hr',
           hr_approved_by = $1,
           hr_approved_at = CURRENT_TIMESTAMP,
           hr_comments = $2,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [deniedBy, comments || null, requestId]
      );

      const updatedRequest = result.rows[0];

      // Send denial notification to employee
      await notificationService.sendDenialNotification(updatedRequest);

      return {
        success: true,
        data: updatedRequest,
        message: 'Leave request denied by HR',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in denyByHR:', error);
      return {
        success: false,
        message: 'Failed to deny leave request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Cancel leave request (employee self-service) - Hard Delete
   */
  async cancelLeaveRequest(id: string, cancelled_by: string): Promise<LeaveRequestResponse> {
    try {
      // Check if leave request exists and belongs to the user
      const checkResult = await query(
        'SELECT id, user_id, status FROM leave_requests WHERE id = $1',
        [id]
      );

      if (checkResult.rows.length === 0) {
        return {
          success: false,
          message: 'Leave request not found',
          timestamp: new Date().toISOString()
        };
      }

      const leaveRequest = checkResult.rows[0];

      // Check if the user is the owner of the leave request
      if (leaveRequest.user_id !== cancelled_by) {
        return {
          success: false,
          message: 'You can only cancel your own leave requests',
          timestamp: new Date().toISOString()
        };
      }

      // Check if the leave request can be cancelled (only pending requests)
      if (leaveRequest.status === 'approved_hr') {
        return {
          success: false,
          message: 'Cannot cancel an approved leave request. Please contact HR.',
          timestamp: new Date().toISOString()
        };
      }

      // Delete related notifications first (to avoid orphaned notifications)
      await query(
        'DELETE FROM notifications WHERE related_entity_type = $1 AND related_entity_id = $2',
        ['leave_request', id]
      );

      // Hard delete the leave request
      const deleteResult = await query(
        'DELETE FROM leave_requests WHERE id = $1 RETURNING id',
        [id]
      );

      if (deleteResult.rows.length === 0) {
        return {
          success: false,
          message: 'Failed to cancel leave request',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        message: 'Leave request cancelled successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in cancelLeaveRequest:', error);
      return {
        success: false,
        message: 'Failed to cancel leave request',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const leaveRequestService = new LeaveRequestService();
