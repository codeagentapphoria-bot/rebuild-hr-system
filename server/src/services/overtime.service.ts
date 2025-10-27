/**
 * Overtime Service
 * 
 * This service handles overtime request management operations for the HR Management System.
 */

import { query } from '../config/database/connection';
import { 
  OvertimeRequest, 
  CreateOvertimeRequest, 
  UpdateOvertimeRequest,
  OvertimeResponse,
  OvertimesResponse
} from '../types/attendance';
import { CustomError } from '../utils/errors';
import { notificationService } from './notification.service';

export class OvertimeService {
  /**
   * Create overtime request
   */
  async createOvertimeRequest(data: CreateOvertimeRequest): Promise<OvertimeResponse> {
    try {
      const { user_id, date, requested_hours, start_time, end_time, reason, requested_by } = data;

      // Validate input
      if (!user_id || !date || !requested_hours || !reason || !requested_by) {
        return {
          success: false,
          message: 'Missing required fields',
          timestamp: new Date().toISOString()
        };
      }

      // Validate requested hours
      if (requested_hours <= 0 || requested_hours > 12) {
        return {
          success: false,
          message: 'Requested hours must be between 1 and 12',
          timestamp: new Date().toISOString()
        };
      }

      // Check if overtime request already exists for this date
      const existingRequest = await query(
        'SELECT id FROM overtime_requests WHERE user_id = $1 AND date = $2',
        [user_id, date]
      );

      if (existingRequest.rows.length > 0) {
        return {
          success: false,
          message: 'Overtime request already exists for this date',
          timestamp: new Date().toISOString()
        };
      }

      // Insert new overtime request
      const result = await query(
        `INSERT INTO overtime_requests (
          user_id, date, requested_hours, approved_hours, start_time, end_time, reason, 
          requested_by, status, approved_by, approved_at, approval_notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9, $10, $11)
        RETURNING *`,
        [
          user_id, 
          date, 
          requested_hours, 
          0, // approved_hours (will be set during approval)
          start_time, 
          end_time, 
          reason, 
          requested_by,
          null, // approved_by (will be set during approval)
          null, // approved_at (will be set during approval)
          null  // approval_notes (will be set during approval)
        ]
      );

      // Send notification to department head
      console.log('[OVERTIME] Sending notification for overtime request:', result.rows[0].id);
      try {
        await notificationService.sendOvertimeRequestNotification(result.rows[0]);
        console.log('[OVERTIME] Notification sent successfully');
      } catch (notifError) {
        console.error('[OVERTIME] Error sending notification:', notifError);
        // Don't fail the request if notification fails
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Overtime request created successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in createOvertimeRequest:', error);
      return {
        success: false,
        message: 'Failed to create overtime request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Update overtime request (approval/denial)
   */
  async updateOvertimeRequest(id: string, data: UpdateOvertimeRequest): Promise<OvertimeResponse> {
    try {
      const { approved_hours, status, approved_by, approval_notes } = data;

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

      // Get current overtime request
      const currentRequest = await query(
        'SELECT * FROM overtime_requests WHERE id = $1',
        [id]
      );

      if (currentRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Overtime request not found',
          timestamp: new Date().toISOString()
        };
      }

      const currentData = currentRequest.rows[0];

      // Validate approved hours
      let finalApprovedHours = 0;
      if (status === 'approved') {
        if (!approved_hours || approved_hours <= 0) {
          return {
            success: false,
            message: 'Approved hours must be greater than 0',
            timestamp: new Date().toISOString()
          };
        }
        if (approved_hours > currentData.requested_hours) {
          return {
            success: false,
            message: 'Approved hours cannot exceed requested hours',
            timestamp: new Date().toISOString()
          };
        }
        finalApprovedHours = approved_hours;
      }

      // Update overtime request
      const result = await query(
        `UPDATE overtime_requests 
         SET 
           approved_hours = $1,
           status = $2,
           approved_by = $3,
           approved_at = CURRENT_TIMESTAMP,
           approval_notes = $4,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING *`,
        [finalApprovedHours, status, approved_by, approval_notes, id]
      );

      return {
        success: true,
        data: result.rows[0],
        message: `Overtime request ${status} successfully`,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in updateOvertimeRequest:', error);
      return {
        success: false,
        message: 'Failed to update overtime request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get overtime request by ID
   */
  async getOvertimeRequest(id: string): Promise<OvertimeResponse> {
    try {
      const result = await query(
        `SELECT ot.*, u.full_name, u.employee_id, d.name as department_name,
                approver.full_name as approver_name
         FROM overtime_requests ot
         JOIN users u ON ot.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         LEFT JOIN users approver ON ot.approved_by = approver.id
         WHERE ot.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return {
          success: false,
          message: 'Overtime request not found',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Overtime request retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getOvertimeRequest:', error);
      return {
        success: false,
        message: 'Failed to retrieve overtime request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get overtime requests for a specific user
   */
  async getOvertimeRequestsByUser(user_id: string, start_date?: string, end_date?: string): Promise<OvertimesResponse> {
    try {
      let queryText = `
        SELECT ot.*, u.full_name, u.employee_id, d.name as department_name,
               approver.full_name as approver_name
        FROM overtime_requests ot
        JOIN users u ON ot.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN users approver ON ot.approved_by = approver.id
        WHERE ot.user_id = $1
      `;
      const queryParams: any[] = [user_id];

      if (start_date && end_date) {
        queryText += ` AND ot.date BETWEEN $2 AND $3`;
        queryParams.push(start_date, end_date);
      }

      queryText += ` ORDER BY ot.date DESC, ot.created_at DESC`;

      const result = await query(queryText, queryParams);

      return {
        success: true,
        data: result.rows,
        message: 'Overtime requests retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getOvertimeRequestsByUser:', error);
      return {
        success: false,
        message: 'Failed to retrieve overtime requests',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get all overtime requests (for HR and Department Heads)
   */
  async getAllOvertimeRequests(start_date?: string, end_date?: string): Promise<OvertimesResponse> {
    try {
      let queryText = `
        SELECT ot.*, u.full_name, u.employee_id, d.name as department_name,
               approver.full_name as approver_name
        FROM overtime_requests ot
        JOIN users u ON ot.user_id = u.id
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN users approver ON ot.approved_by = approver.id
        WHERE 1=1
      `;
      const queryParams: any[] = [];

      if (start_date && end_date) {
        queryText += ` AND ot.date BETWEEN $1 AND $2`;
        queryParams.push(start_date, end_date);
      }

      queryText += ` ORDER BY ot.date DESC, ot.created_at DESC`;

      const result = await query(queryText, queryParams);

      return {
        success: true,
        data: result.rows,
        message: 'All overtime requests retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getAllOvertimeRequests:', error);
      return {
        success: false,
        message: 'Failed to retrieve overtime requests',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get pending overtime requests
   */
  async getPendingOvertimeRequests(): Promise<OvertimesResponse> {
    try {
      const result = await query(
        `SELECT ot.*, u.full_name, u.employee_id, d.name as department_name
         FROM overtime_requests ot
         JOIN users u ON ot.user_id = u.id
         LEFT JOIN departments d ON u.department_id = d.id
         WHERE ot.status = 'pending'
         ORDER BY ot.created_at ASC`,
        []
      );

      return {
        success: true,
        data: result.rows,
        message: 'Pending overtime requests retrieved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in getPendingOvertimeRequests:', error);
      return {
        success: false,
        message: 'Failed to retrieve pending overtime requests',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Approve overtime request
   */
  async approveOvertimeRequest(
    requestId: string,
    approvedBy: string,
    approvedHours: number,
    approvalNotes?: string
  ): Promise<OvertimeResponse> {
    try {
      // Check if request exists and is pending
      const existingRequest = await query(
        'SELECT * FROM overtime_requests WHERE id = $1 AND status = $2',
        [requestId, 'pending']
      );

      if (existingRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Overtime request not found or not pending approval',
          timestamp: new Date().toISOString()
        };
      }

      // Update overtime request with approval
      const result = await query(
        `UPDATE overtime_requests 
         SET 
           status = 'approved',
           approved_hours = $1,
           approved_by = $2,
           approved_at = CURRENT_TIMESTAMP,
           approval_notes = $3,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $4
         RETURNING *`,
        [approvedHours, approvedBy, approvalNotes || null, requestId]
      );

      const updatedRequest = result.rows[0];

      // Send approval notification to employee
      console.log('[OVERTIME] Sending approval notification for request:', updatedRequest.id);
      try {
        await notificationService.sendOvertimeApprovalNotification(updatedRequest);
        console.log('[OVERTIME] Approval notification sent successfully');
      } catch (notifError) {
        console.error('[OVERTIME] Error sending approval notification:', notifError);
        // Don't fail the approval if notification fails
      }

      return {
        success: true,
        data: updatedRequest,
        message: 'Overtime request approved successfully',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in approveOvertimeRequest:', error);
      return {
        success: false,
        message: 'Failed to approve overtime request',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Deny overtime request
   */
  async denyOvertimeRequest(
    requestId: string,
    deniedBy: string,
    approvalNotes?: string
  ): Promise<OvertimeResponse> {
    try {
      // Check if request exists and is pending
      const existingRequest = await query(
        'SELECT * FROM overtime_requests WHERE id = $1 AND status = $2',
        [requestId, 'pending']
      );

      if (existingRequest.rows.length === 0) {
        return {
          success: false,
          message: 'Overtime request not found or not pending approval',
          timestamp: new Date().toISOString()
        };
      }

      // Update overtime request with denial
      const result = await query(
        `UPDATE overtime_requests 
         SET 
           status = 'denied',
           approved_hours = 0,
           approved_by = $1,
           approved_at = CURRENT_TIMESTAMP,
           approval_notes = $2,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING *`,
        [deniedBy, approvalNotes || null, requestId]
      );

      const updatedRequest = result.rows[0];

      // Send denial notification to employee
      console.log('[OVERTIME] Sending denial notification for request:', updatedRequest.id);
      try {
        await notificationService.sendOvertimeDenialNotification(updatedRequest);
        console.log('[OVERTIME] Denial notification sent successfully');
      } catch (notifError) {
        console.error('[OVERTIME] Error sending denial notification:', notifError);
        // Don't fail the denial if notification fails
      }

      return {
        success: true,
        data: updatedRequest,
        message: 'Overtime request denied',
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error in denyOvertimeRequest:', error);
      return {
        success: false,
        message: 'Failed to deny overtime request',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// Export singleton instance
export const overtimeService = new OvertimeService();
