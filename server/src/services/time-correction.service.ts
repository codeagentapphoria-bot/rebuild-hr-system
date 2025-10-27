/**
 * Time Correction Service
 * 
 * This service handles time correction request management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  TimeCorrectionRequest, 
  CreateTimeCorrectionRequest, 
  UpdateTimeCorrectionRequest,
  TimeCorrectionResponse,
  TimeCorrectionsResponse
} from '../types/attendance';
import { CustomError } from '../utils/errors';
import { notificationService } from './notification.service';

export class TimeCorrectionService {
  /**
   * Create time correction request
   */
  async createTimeCorrectionRequest(data: CreateTimeCorrectionRequest): Promise<TimeCorrectionResponse> {
    try {
      const { user_id, attendance_record_id, correction_type, requested_time, reason } = data;

      // Validate input
      if (!user_id || !attendance_record_id || !correction_type || !requested_time || !reason) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate correction type
      if (!['morning_in', 'morning_out', 'afternoon_in', 'afternoon_out'].includes(correction_type)) {
        return {
          success: false,
          message: 'Invalid correction type',
          timestamp: new Date().toISOString()
        };
      }

      // Validate requested time (must be between 6:00 AM and 8:00 PM)
      const timeDecimal = parseFloat(requested_time.replace(':', '.'));
      if (timeDecimal < 6.0 || timeDecimal > 20.0) {
        return {
          success: false,
          message: 'Requested time must be between 6:00 AM and 8:00 PM',
          timestamp: new Date().toISOString()
        };
      }

      // Check if attendance record exists
      const attendanceRecord = await query(
        'SELECT * FROM attendance_records WHERE id = $1 AND user_id = $2',
        [attendance_record_id, user_id]
      );

      if (attendanceRecord.rows.length === 0) {
        return {
          success: false,
          message: 'Attendance record not found',
          timestamp: new Date().toISOString()
        };
      }

      // Check if time correction request already exists for this type
      const existingRequest = await query(
        'SELECT id FROM time_correction_requests WHERE user_id = $1 AND attendance_record_id = $2 AND correction_type = $3',
        [user_id, attendance_record_id, correction_type]
      );

      if (existingRequest.rows.length > 0) {
        return {
          success: false,
          message: 'Time correction request already exists for this type',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new time correction request
      const result = await query(
        `INSERT INTO time_correction_requests (
          user_id, attendance_record_id, correction_type, requested_time, reason, status,
          approved_time, approved_by, approved_at, approval_comments
        ) VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8, $9)
        RETURNING *`,
        [
          user_id, 
          attendance_record_id, 
          correction_type, 
          requested_time, 
          reason,
          null, // approved_time (will be set during approval)
          null, // approved_by (will be set during approval)
          null, // approved_at (will be set during approval)
          null  // approval_comments (will be set during approval)
        ]
      );

      // Send notification to department head
      await notificationService.sendTimeCorrectionNotification(result.rows[0]);

      return {
        success: true,
        data: result.rows[0],
        message: 'Time correction request created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createTimeCorrectionRequest:', error);
      return {
        success: false,
        message: 'Failed to create time correction request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update time correction request (approval/denial)
   */
  async updateTimeCorrectionRequest(id: string, data: UpdateTimeCorrectionRequest): Promise<TimeCorrectionResponse> {
    try {
      const { approved_time, status, approved_by, approval_comments } = data;

      // Validate input
      if (!status || !approved_by) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate status
      if (!['approved', 'denied'].includes(status)) {
        return {
          success: false,
          message: 'Status must be either approved or denied',
          timestamp: new Date().toISOString()
        };
      }

      // Get current time correction request
      const currentRequest = await query(
        'SELECT * FROM time_correction_requests WHERE id = $1',
        [id]
      );

      if (currentRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Time correction request not found',
          timestamp: new Date().toISOString()
        };
      }

      // Validate approved time if status is approved
      if (status === 'approved') {
        if (!approved_time) {
          return {
            success: false,
            message: 'Approved time is required when approving the request',
            timestamp: new Date().toISOString()
          };
        }

        // Validate approved time (must be between 6:00 AM and 8:00 PM)
        const timeDecimal = parseFloat(approved_time.replace(':', '.'));
        if (timeDecimal < 6.0 || timeDecimal > 20.0) {
          return {
            success: false,
            message: 'Approved time must be between 6:00 AM and 8:00 PM',
            timestamp: new Date().toISOString()
          };
        }
      }

      // Update time correction request
      const result = await query(
        `UPDATE time_correction_requests 
         SET 
           approved_time = $1,
           status = $2,
           approved_by = $3,
           approved_at = CURRENT_TIMESTAMP,
           approval_comments = $4,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING *`,
        [approved_time, status, approved_by, approval_comments, id]
      );

      // If approved, update the attendance record
      if (status === 'approved') {
        const timeCorrection = result.rows[0];
        await this.applyTimeCorrection(timeCorrection);
      }

      // Send notification to employee
      try {
        if (status === 'approved') {
          await notificationService.sendTimeCorrectionApprovalNotification(result.rows[0]);
        } else if (status === 'denied') {
          await notificationService.sendTimeCorrectionDenialNotification(result.rows[0]);
        }
      } catch (notificationError) {
        console.error('Failed to send time correction notification:', notificationError);
        // Don't fail the request if notification fails
      }

      return {
        success: true,
        data: result.rows[0],
        message: `Time correction request ${status} successfully`,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateTimeCorrectionRequest:', error);
      return {
        success: false,
        message: 'Failed to update time correction request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Apply time correction to attendance record
   */
  private async applyTimeCorrection(timeCorrection: TimeCorrectionRequest): Promise<void> {
    try {
      const { attendance_record_id, correction_type, approved_time } = timeCorrection;

      // Map correction type to database field
      const fieldMap: { [key: string]: string } = {
        'morning_in': 'morning_login_time',
        'morning_out': 'morning_logout_time',
        'afternoon_in': 'afternoon_login_time',
        'afternoon_out': 'afternoon_logout_time'
      };

      const fieldName = fieldMap[correction_type];
      if (!fieldName) {
        throw new Error('Invalid correction type');
      }

      // Update attendance record
      await query(
        `UPDATE attendance_records 
         SET ${fieldName} = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [approved_time, attendance_record_id]
      );

      // Recalculate attendance
      const attendanceRecord = await query(
        'SELECT user_id, date FROM attendance_records WHERE id = $1',
        [attendance_record_id]
      );

      if (attendanceRecord.rows.length > 0) {
        const { user_id, date } = attendanceRecord.rows[0];
        // Import attendance service to recalculate
        const { attendanceService } = await import('./attendance.service');
        await attendanceService.recalculateAttendance(user_id, date);
      }

    } catch (error) {
      console.error('Error in applyTimeCorrection:', error);
      throw error;
    }
  }

  /**
   * Get time correction request by ID
   */
  async getTimeCorrectionRequest(id: string): Promise<TimeCorrectionResponse> {
    try {
      const result = await query(
        `SELECT tcr.*, u.full_name, u.employee_id, d.name as department_name,
                approver.full_name as approver_name, ar.date as attendance_date
         FROM time_correction_requests tcr
         JOIN users u ON tcr.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         LEFT JOIN users approver ON tcr.approved_by = approver.id
         LEFT JOIN attendance_records ar ON tcr.attendance_record_id = ar.id
         WHERE tcr.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Time correction request not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Time correction request retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getTimeCorrectionRequest:', error);
      return {
        success: false,
        message: 'Failed to retrieve time correction request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get time correction requests for a specific user
   */
  async getTimeCorrectionRequestsByUser(user_id: string, start_date?: string, end_date?: string): Promise<TimeCorrectionsResponse> {
    try {
      let queryText = `
        SELECT tcr.*, u.full_name, u.employee_id, d.name as department_name,
               approver.full_name as approver_name, ar.date as attendance_date
        FROM time_correction_requests tcr
        JOIN users u ON tcr.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN users approver ON tcr.approved_by = approver.id
        LEFT JOIN attendance_records ar ON tcr.attendance_record_id = ar.id
        WHERE tcr.user_id = $1
      `;
      const queryParams: any[] = [user_id];

      if (start_date && end_date) {
        queryText += ` AND ar.date BETWEEN $2 AND $3`;
        queryParams.push(start_date, end_date);
      }

      queryText += ` ORDER BY tcr.created_at DESC`;

      const result = await query(queryText, queryParams);

      return {
        success: true,
        data: result.rows,
        message: 'Time correction requests retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getTimeCorrectionRequestsByUser:', error);
      return {
        success: false,
        message: 'Failed to retrieve time correction requests',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all time correction requests (for HR and Department Heads)
   */
  async getAllTimeCorrectionRequests(start_date?: string, end_date?: string): Promise<TimeCorrectionsResponse> {
    try {
      let queryText = `
        SELECT tcr.*, u.full_name, u.employee_id, d.name as department_name,
               approver.full_name as approver_name, ar.date as attendance_date
        FROM time_correction_requests tcr
        JOIN users u ON tcr.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN users approver ON tcr.approved_by = approver.id
        LEFT JOIN attendance_records ar ON tcr.attendance_record_id = ar.id
        WHERE 1=1
      `;
      const queryParams: any[] = [];

      if (start_date && end_date) {
        queryText += ` AND ar.date BETWEEN $1 AND $2`;
        queryParams.push(start_date, end_date);
      }

      queryText += ` ORDER BY tcr.created_at DESC`;

      const result = await query(queryText, queryParams);

      return {
        success: true,
        data: result.rows,
        message: 'All time correction requests retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllTimeCorrectionRequests:', error);
      return {
        success: false,
        message: 'Failed to retrieve time correction requests',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get pending time correction requests
   */
  async getPendingTimeCorrectionRequests(): Promise<TimeCorrectionsResponse> {
    try {
      const result = await query(
        `SELECT tcr.*, u.full_name, u.employee_id, d.name as department_name,
                ar.date as attendance_date
         FROM time_correction_requests tcr
         JOIN users u ON tcr.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         LEFT JOIN attendance_records ar ON tcr.attendance_record_id = ar.id
         WHERE tcr.status = 'pending'
         ORDER BY tcr.created_at ASC`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Pending time correction requests retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPendingTimeCorrectionRequests:', error);
      return {
        success: false,
        message: 'Failed to retrieve pending time correction requests',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Approve time correction request
   */
  async approveTimeCorrectionRequest(
    requestId: string,
    approvedBy: string,
    approvedTime: string,
    approvalComments?: string
  ): Promise<TimeCorrectionResponse> {
    try {
      // Check if request exists and is pending
      const existingRequest = await query(
        'SELECT * FROM time_correction_requests WHERE id = $1 AND status = $2',
        [requestId, 'pending']
      );

      if (existingRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Time correction request not found or not pending approval',
          timestamp: new Date().toISOString()
        };
      }

      // Update time correction request with approval
      const result = await query(
        `UPDATE time_correction_requests 
         SET 
           status = 'approved',
           approved_time = $1,
           approved_by = $2,
           approved_at = CURRENT_TIMESTAMP,
           approval_comments = $3,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $4
         RETURNING *`,
        [approvedTime, approvedBy, approvalComments || null, requestId]
      );

      const updatedRequest = result.rows[0];

      // Send approval notification to employee
      await notificationService.sendTimeCorrectionApprovalNotification(updatedRequest);

      return {
        success: true,
        data: updatedRequest,
        message: 'Time correction request approved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in approveTimeCorrectionRequest:', error);
      return {
        success: false,
        message: 'Failed to approve time correction request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Deny time correction request
   */
  async denyTimeCorrectionRequest(
    requestId: string,
    deniedBy: string,
    approvalComments?: string
  ): Promise<TimeCorrectionResponse> {
    try {
      // Check if request exists and is pending
      const existingRequest = await query(
        'SELECT * FROM time_correction_requests WHERE id = $1 AND status = $2',
        [requestId, 'pending']
      );

      if (existingRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Time correction request not found or not pending approval',
          timestamp: new Date().toISOString()
        };
      }

      // Update time correction request with denial
      const result = await query(
        `UPDATE time_correction_requests 
         SET 
           status = 'denied',
           approved_time = null,
           approved_by = $1,
           approved_at = CURRENT_TIMESTAMP,
           approval_comments = $2,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [deniedBy, approvalComments || null, requestId]
      );

      const updatedRequest = result.rows[0];

      // Send denial notification to employee
      await notificationService.sendTimeCorrectionDenialNotification(updatedRequest);

      return {
        success: true,
        data: updatedRequest,
        message: 'Time correction request denied',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in denyTimeCorrectionRequest:', error);
      return {
        success: false,
        message: 'Failed to deny time correction request',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const timeCorrectionService = new TimeCorrectionService();
