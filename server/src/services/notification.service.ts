import { query } from '../config/database';
import { Notification, CreateNotificationData, NotificationResponse, NotificationsResponse } from '../types/notification';

export class NotificationService {
  /**
   * Create a new notification
   */
  async createNotification(data: CreateNotificationData): Promise<NotificationResponse> {
    try {
      const result = await query(
        `INSERT INTO notifications (
          user_id, title, message, type, related_entity_type, 
          related_entity_id, is_important, action_url, action_text
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          data.user_id,
          data.title,
          data.message,
          data.type,
          data.related_entity_type || null,
          data.related_entity_id || null,
          data.is_important || false,
          data.action_url || null,
          data.action_text || null
        ]
      );

      const notification = result.rows[0];

      return {
        success: true,
        data: notification,
        message: 'Notification created successfully',
        timestamp: new Date().toISOString()
      };
    } catch (error: any) {
      throw new Error(`Failed to create notification: ${error.message}`);
    }
  }

  /**
   * Get notifications for a user
   */
  async getNotificationsByUser(
    userId: string,
    limit: number = 50,
    offset: number = 0,
    unreadOnly: boolean = false
  ): Promise<NotificationsResponse> {
    try {
      let whereClause = 'WHERE user_id = $1';
      const params: any[] = [userId];
      let paramIndex = 2;

      if (unreadOnly) {
        whereClause += ` AND is_read = $${paramIndex}`;
        params.push(false);
        paramIndex++;
      }

      // Get notifications
      const notificationsResult = await query(
        `SELECT * FROM notifications 
         ${whereClause}
         ORDER BY created_at DESC 
         LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        [...params, limit, offset]
      );

      // Get unread count
      const unreadResult = await query(
        'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = false',
        [userId]
      );

      // Get total count
      const totalResult = await query(
        'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1',
        [userId]
      );

      return {
        success: true,
        data: {
          notifications: notificationsResult.rows,
          unread_count: parseInt(unreadResult.rows[0].count),
          total_count: parseInt(totalResult.rows[0].count)
        },
        message: 'Notifications retrieved successfully',
        timestamp: new Date().toISOString()
      };
    } catch (error: any) {
      throw new Error(`Failed to get notifications: ${error.message}`);
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<NotificationResponse> {
    try {
      const result = await query(
        `UPDATE notifications 
         SET is_read = true, read_at = CURRENT_TIMESTAMP 
         WHERE id = $1 AND user_id = $2 
         RETURNING *`,
        [notificationId, userId]
      );

      if (result.rows.length === 0) {
        throw new Error('Notification not found or access denied');
      }

      return {
        success: true,
        data: result.rows[0],
        message: 'Notification marked as read',
        timestamp: new Date().toISOString()
      };
    } catch (error: any) {
      throw new Error(`Failed to mark notification as read: ${error.message}`);
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<{ success: boolean; message: string; timestamp: string }> {
    try {
      await query(
        `UPDATE notifications 
         SET is_read = true, read_at = CURRENT_TIMESTAMP 
         WHERE user_id = $1 AND is_read = false`,
        [userId]
      );

      return {
        success: true,
        message: 'All notifications marked as read',
        timestamp: new Date().toISOString()
      };
    } catch (error: any) {
      throw new Error(`Failed to mark all notifications as read: ${error.message}`);
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string, userId: string): Promise<{ success: boolean; message: string; timestamp: string }> {
    try {
      const result = await query(
        'DELETE FROM notifications WHERE id = $1 AND user_id = $2',
        [notificationId, userId]
      );

      if (result.rowCount === 0) {
        return {
          success: false,
          message: 'Notification not found or access denied',
          timestamp: new Date().toISOString()
        };
      }

      return {
        success: true,
        message: 'Notification deleted successfully',
        timestamp: new Date().toISOString()
      };
    } catch (error: any) {
      console.error('Error deleting notification:', error);
      return {
        success: false,
        message: 'Failed to delete notification',
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get unread count for a user
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const result = await query(
        'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = false',
        [userId]
      );

      return parseInt(result.rows[0].count);
    } catch (error: any) {
      throw new Error(`Failed to get unread count: ${error.message}`);
    }
  }

  /**
   * Create notification for multiple users (bulk notification)
   */
  async createBulkNotification(
    userIds: string[],
    title: string,
    message: string,
    type: string,
    options?: {
      related_entity_type?: string;
      related_entity_id?: string;
      is_important?: boolean;
      action_url?: string;
      action_text?: string;
    }
  ): Promise<{ success: boolean; message: string; timestamp: string }> {
    try {
      if (userIds.length === 0) {
        return {
          success: true,
          message: 'No users to notify',
          timestamp: new Date().toISOString()
        };
      }

      // Create bulk insert query (9 columns)
      const values = userIds.map((userId, index) => {
        const baseIndex = index * 9;
        return `($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7}, $${baseIndex + 8}, $${baseIndex + 9})`;
      }).join(', ');

      const params = userIds.flatMap(userId => [
        userId,
        title,
        message,
        type,
        options?.related_entity_type || null,
        options?.related_entity_id || null,
        options?.is_important || false,
        options?.action_url || null,
        options?.action_text || null
      ]);

      await query(
        `INSERT INTO notifications (
          user_id, title, message, type, related_entity_type, 
          related_entity_id, is_important, action_url, action_text
        ) VALUES ${values}`,
        params
      );

      return {
        success: true,
        message: `Notifications created for ${userIds.length} users`,
        timestamp: new Date().toISOString()
      };
    } catch (error: any) {
      throw new Error(`Failed to create bulk notifications: ${error.message}`);
    }
  }

  /**
   * Create notification for department heads
   */
  async notifyDepartmentHeads(
    title: string,
    message: string,
    type: string,
    options?: {
      related_entity_type?: string;
      related_entity_id?: string;
      is_important?: boolean;
      action_url?: string;
      action_text?: string;
    }
  ): Promise<{ success: boolean; message: string; timestamp: string }> {
    try {
      // Get all department heads
      const result = await query(
        'SELECT id FROM users WHERE role = $1 AND is_active = true',
        ['department_head']
      );

      const departmentHeadIds = result.rows.map((row: any) => row.id);

      if (departmentHeadIds.length === 0) {
        return {
          success: true,
          message: 'No department heads found to notify',
          timestamp: new Date().toISOString()
        };
      }

      return await this.createBulkNotification(departmentHeadIds, title, message, type, options);
    } catch (error: any) {
      throw new Error(`Failed to notify department heads: ${error.message}`);
    }
  }

  /**
   * Create notification for HR users
   */
  async notifyHRUsers(
    title: string,
    message: string,
    type: string,
    options?: {
      related_entity_type?: string;
      related_entity_id?: string;
      is_important?: boolean;
      action_url?: string;
      action_text?: string;
    }
  ): Promise<{ success: boolean; message: string; timestamp: string }> {
    try {
      // Get all HR users
      const result = await query(
        'SELECT id FROM users WHERE role = $1 AND is_active = true',
        ['hr']
      );

      const hrUserIds = result.rows.map((row: any) => row.id);

      if (hrUserIds.length === 0) {
        return {
          success: true,
          message: 'No HR users found to notify',
          timestamp: new Date().toISOString()
        };
      }

      return await this.createBulkNotification(hrUserIds, title, message, type, options);
    } catch (error: any) {
      throw new Error(`Failed to notify HR users: ${error.message}`);
    }
  }

  // Legacy methods for backward compatibility
  async sendLeaveRequestNotification(leaveRequest: any): Promise<void> {
    try {
      // Get department head for the employee
      const userResult = await query(
        'SELECT department_id FROM users WHERE id = $1',
        [leaveRequest.user_id]
      );
      
      if (userResult.rows.length === 0) return;
      
      const departmentId = userResult.rows[0].department_id;
      if (!departmentId) return;
      
      // Get department head
      const deptHeadResult = await query(
        'SELECT id FROM users WHERE department_id = $1 AND role = $2',
        [departmentId, 'department_head']
      );
      
      if (deptHeadResult.rows.length === 0) return;
      
      const departmentHeadId = deptHeadResult.rows[0].id;
      
      // Get employee name
      const employeeResult = await query(
        'SELECT full_name FROM users WHERE id = $1',
        [leaveRequest.user_id]
      );
      
      const employeeName = employeeResult.rows[0]?.full_name || 'Employee';
      
      // Create notification for department head
      await this.createNotification({
        user_id: departmentHeadId,
        title: 'New Leave Request',
        message: `${employeeName} has submitted a leave request for ${leaveRequest.total_days} day(s)`,
        type: 'leave_request',
        related_entity_type: 'leave_request',
        related_entity_id: leaveRequest.id,
        is_important: true,
        action_url: '/dept-head/approvals',
        action_text: 'Review Request'
      });
    } catch (error) {
      console.error('Error sending leave request notification:', error);
    }
  }

  async sendApprovalNotification(request: any): Promise<void> {
    try {
      // Get employee name
      const employeeResult = await query(
        'SELECT full_name FROM users WHERE id = $1',
        [request.user_id]
      );
      
      const employeeName = employeeResult.rows[0]?.full_name || 'Employee';
      
      // Check if approval notification already exists for this request
      const existingNotification = await query(
        'SELECT id FROM notifications WHERE user_id = $1 AND related_entity_type = $2 AND related_entity_id = $3 AND title = $4',
        [request.user_id, 'leave_request', request.id, 'Leave Request Approved']
      );
      
      if (existingNotification.rows.length === 0) {
        // Create notification for employee
        await this.createNotification({
          user_id: request.user_id,
          title: 'Leave Request Approved',
          message: `Your leave request for ${request.total_days} day(s) has been approved`,
          type: 'success',
          related_entity_type: 'leave_request',
          related_entity_id: request.id,
          is_important: false,
          action_url: '/employee/leave',
          action_text: 'View Details'
        });
      }
    } catch (error) {
      console.error('Error sending approval notification:', error);
    }
  }

  async sendDenialNotification(request: any): Promise<void> {
    try {
      // Get employee name
      const employeeResult = await query(
        'SELECT full_name FROM users WHERE id = $1',
        [request.user_id]
      );
      
      const employeeName = employeeResult.rows[0]?.full_name || 'Employee';
      
      // Create notification for employee
      await this.createNotification({
        user_id: request.user_id,
        title: 'Leave Request Denied',
        message: `Your leave request for ${request.total_days} day(s) has been denied`,
        type: 'warning',
        related_entity_type: 'leave_request',
        related_entity_id: request.id,
        is_important: true,
        action_url: '/employee/leave',
        action_text: 'View Details'
      });
    } catch (error) {
      console.error('Error sending denial notification:', error);
    }
  }

  async sendHRReviewNotification(request: any): Promise<void> {
    try {
      // Get all HR users
      const hrResult = await query(
        'SELECT id FROM users WHERE role = $1',
        ['hr']
      );
      
      // Get employee name
      const employeeResult = await query(
        'SELECT full_name FROM users WHERE id = $1',
        [request.user_id]
      );
      
      const employeeName = employeeResult.rows[0]?.full_name || 'Employee';
      
      // Create notifications for all HR users (check for duplicates first)
      for (const hr of hrResult.rows) {
        // Check if notification already exists for this request
        const existingNotification = await query(
          'SELECT id FROM notifications WHERE user_id = $1 AND related_entity_type = $2 AND related_entity_id = $3 AND title = $4',
          [hr.id, 'leave_request', request.id, 'Leave Request Ready for HR Review']
        );
        
        if (existingNotification.rows.length === 0) {
          await this.createNotification({
            user_id: hr.id,
            title: 'Leave Request Ready for HR Review',
            message: `${employeeName}'s leave request has been approved by department head and is ready for HR review`,
            type: 'leave_request',
            related_entity_type: 'leave_request',
            related_entity_id: request.id,
            is_important: true,
            action_url: '/hr/leave',
            action_text: 'Review Request'
          });
        }
      }
    } catch (error) {
      console.error('Error sending HR review notification:', error);
    }
  }

  async sendOvertimeRequestNotification(overtimeRequest: any): Promise<void> {
    try {
      console.log('Sending overtime request notification for:', overtimeRequest.id);
      
      // Get employee details
      const employeeResult = await query(
        'SELECT full_name, department_id FROM users WHERE id = $1',
        [overtimeRequest.user_id]
      );
      
      if (employeeResult.rows.length === 0) {
        console.error('Employee not found for overtime request:', overtimeRequest.user_id);
        return;
      }
      
      const employee = employeeResult.rows[0];
      
      // Get department head
      const departmentHeadResult = await query(
        `SELECT u.id, u.full_name, u.email 
         FROM users u 
         WHERE u.department_id = $1 AND u.role = 'department_head' AND u.is_active = true`,
        [employee.department_id]
      );
      
      if (departmentHeadResult.rows.length === 0) {
        console.error('Department head not found for department:', employee.department_id);
        return;
      }
      
      const departmentHead = departmentHeadResult.rows[0];
      
      // Create notification for department head
      await this.createNotification({
        user_id: departmentHead.id,
        title: 'New Overtime Request',
        message: `${employee.full_name} has submitted an overtime request for ${overtimeRequest.date} (${overtimeRequest.requested_hours} hours)`,
        type: 'overtime_request',
        related_entity_type: 'overtime_request',
        related_entity_id: overtimeRequest.id,
        is_important: true,
        action_url: `/dept-head/approvals?tab=overtime`,
        action_text: 'Review Request'
      });
      
      console.log('Overtime request notification sent to department head:', departmentHead.email);
      
    } catch (error) {
      console.error('Error sending overtime request notification:', error);
    }
  }

  async sendPayrollNotification(payrollData: any): Promise<void> {
    try {
      const periodName = payrollData?.period_name || 'the current period';

      // Notify all department heads that payroll was generated
      await this.notifyDepartmentHeads(
        'Payroll Generated',
        `Payroll for ${periodName} has been generated and is being prepared for department review`,
        'payroll',
        {
          action_url: '/dept-head/payroll',
          action_text: 'Review Payroll',
          related_entity_type: undefined,
          related_entity_id: payrollData?.id,
          is_important: true,
        }
      );
    } catch (error) {
      console.error('Failed to send payroll generated notification:', error);
    }
  }

  /**
   * Notify all employees in a payroll period that payroll was distributed
   */
  async notifyEmployeesOfPayrollDistribution(periodId: string, periodName: string): Promise<void> {
    try {
      // Get all employee user_ids for this payroll period
      const result = await query(
        `SELECT DISTINCT user_id FROM payroll_records WHERE payroll_period_id = $1`,
        [periodId]
      );

      const employeeIds = result.rows.map((r: any) => r.user_id).filter(Boolean);
      if (employeeIds.length === 0) {
        return;
      }

      await this.createBulkNotification(
        employeeIds,
        'Payroll Distributed',
        `Your paystub for ${periodName} is now available`,
        'success',
        {
          action_url: `/employee/payroll?period_id=${periodId}&download=1`,
          action_text: 'Download Paystub',
          related_entity_type: undefined,
          related_entity_id: periodId,
          is_important: false,
        }
      );
    } catch (error) {
      console.error('Failed to notify employees of payroll distribution:', error);
    }
  }

  async sendTimeCorrectionApprovalNotification(timeCorrectionRequest: any): Promise<void> {
    try {
      console.log('[NOTIFICATION] Sending time correction approval notification for:', timeCorrectionRequest.id);
      
      // Get employee details and attendance record date
      const employeeResult = await query(
        `SELECT u.full_name, ar.date 
         FROM users u 
         JOIN attendance_records ar ON ar.id = $1 
         WHERE u.id = $2`,
        [timeCorrectionRequest.attendance_record_id, timeCorrectionRequest.user_id]
      );
      
      if (employeeResult.rows.length === 0) {
        console.error('[NOTIFICATION] Employee or attendance record not found for time correction request:', timeCorrectionRequest.user_id);
        return;
      }
      
      const employee = employeeResult.rows[0];
      
      // Check if approval notification already exists for this request
      const existingNotification = await query(
        'SELECT id FROM notifications WHERE user_id = $1 AND related_entity_type = $2 AND related_entity_id = $3 AND title = $4',
        [timeCorrectionRequest.user_id, 'time_correction_request', timeCorrectionRequest.id, 'Time Correction Request Approved']
      );
      
      if (existingNotification.rows.length > 0) {
        console.log('[NOTIFICATION] Approval notification already exists, skipping');
        return;
      }
      
      // Create notification for employee
      await this.createNotification({
        user_id: timeCorrectionRequest.user_id,
        title: 'Time Correction Request Approved',
        message: `Your time correction request for ${employee.date} has been approved`,
        type: 'success',
        related_entity_type: 'time_correction_request',
        related_entity_id: timeCorrectionRequest.id,
        is_important: false,
        action_url: '/employee/time-corrections',
        action_text: 'View Details'
      });
      
      console.log('[NOTIFICATION] Time correction approval notification sent to employee:', employee.full_name);
      
    } catch (error) {
      console.error('[NOTIFICATION] Error sending time correction approval notification:', error);
    }
  }

  async sendTimeCorrectionDenialNotification(timeCorrectionRequest: any): Promise<void> {
    try {
      console.log('[NOTIFICATION] Sending time correction denial notification for:', timeCorrectionRequest.id);
      
      // Get employee details and attendance record date
      const employeeResult = await query(
        `SELECT u.full_name, ar.date 
         FROM users u 
         JOIN attendance_records ar ON ar.id = $1 
         WHERE u.id = $2`,
        [timeCorrectionRequest.attendance_record_id, timeCorrectionRequest.user_id]
      );
      
      if (employeeResult.rows.length === 0) {
        console.error('[NOTIFICATION] Employee or attendance record not found for time correction request:', timeCorrectionRequest.user_id);
        return;
      }
      
      const employee = employeeResult.rows[0];
      
      // Check if denial notification already exists for this request
      const existingNotification = await query(
        'SELECT id FROM notifications WHERE user_id = $1 AND related_entity_type = $2 AND related_entity_id = $3 AND title = $4',
        [timeCorrectionRequest.user_id, 'time_correction_request', timeCorrectionRequest.id, 'Time Correction Request Denied']
      );
      
      if (existingNotification.rows.length > 0) {
        console.log('[NOTIFICATION] Denial notification already exists, skipping');
        return;
      }
      
      // Create notification for employee
      await this.createNotification({
        user_id: timeCorrectionRequest.user_id,
        title: 'Time Correction Request Denied',
        message: `Your time correction request for ${employee.date} has been denied`,
        type: 'warning',
        related_entity_type: 'time_correction_request',
        related_entity_id: timeCorrectionRequest.id,
        is_important: true,
        action_url: '/employee/time-corrections',
        action_text: 'View Details'
      });
      
      console.log('[NOTIFICATION] Time correction denial notification sent to employee:', employee.full_name);
      
    } catch (error) {
      console.error('[NOTIFICATION] Error sending time correction denial notification:', error);
    }
  }

  async sendTimeCorrectionNotification(timeCorrectionRequest: any): Promise<void> {
    try {
      console.log('[NOTIFICATION] Sending time correction notification for:', timeCorrectionRequest.id);
      
      // Get employee details and attendance record date
      const employeeResult = await query(
        `SELECT u.full_name, u.department_id, ar.date 
         FROM users u 
         JOIN attendance_records ar ON ar.id = $1 
         WHERE u.id = $2`,
        [timeCorrectionRequest.attendance_record_id, timeCorrectionRequest.user_id]
      );
      
      if (employeeResult.rows.length === 0) {
        console.error('[NOTIFICATION] Employee or attendance record not found for time correction request:', timeCorrectionRequest.user_id);
        return;
      }
      
      const employee = employeeResult.rows[0];
      
      // Get department head
      const departmentHeadResult = await query(
        `SELECT u.id, u.full_name, u.email 
         FROM users u 
         WHERE u.department_id = $1 AND u.role = 'department_head' AND u.is_active = true`,
        [employee.department_id]
      );
      
      if (departmentHeadResult.rows.length === 0) {
        console.error('[NOTIFICATION] Department head not found for department:', employee.department_id);
        return;
      }
      
      const departmentHead = departmentHeadResult.rows[0];
      
      // Create notification for department head
      await this.createNotification({
        user_id: departmentHead.id,
        title: 'New Time Correction Request',
        message: `${employee.full_name} has submitted a time correction request for ${employee.date}`,
        type: 'time_correction',
        related_entity_type: 'time_correction_request',
        related_entity_id: timeCorrectionRequest.id,
        is_important: true,
        action_url: `/dept-head/approvals?tab=time-corrections`,
        action_text: 'Review Request'
      });
      
      console.log('[NOTIFICATION] Time correction notification sent to department head:', departmentHead.email);
      
    } catch (error) {
      console.error('[NOTIFICATION] Error sending time correction notification:', error);
    }
  }

  async sendOvertimeApprovalNotification(overtimeRequest: any): Promise<void> {
    try {
      console.log('[NOTIFICATION] Sending overtime approval notification for:', overtimeRequest.id);
      
      // Get employee details
      const employeeResult = await query(
        'SELECT full_name, email FROM users WHERE id = $1',
        [overtimeRequest.user_id]
      );
      
      if (employeeResult.rows.length === 0) {
        console.error('[NOTIFICATION] Employee not found for overtime request:', overtimeRequest.user_id);
        return;
      }
      
      const employee = employeeResult.rows[0];
      
      // Check if approval notification already exists for this request
      const existingNotification = await query(
        'SELECT id FROM notifications WHERE user_id = $1 AND related_entity_type = $2 AND related_entity_id = $3 AND title = $4',
        [overtimeRequest.user_id, 'overtime_request', overtimeRequest.id, 'Overtime Request Approved']
      );
      
      if (existingNotification.rows.length > 0) {
        console.log('[NOTIFICATION] Approval notification already exists, skipping');
        return;
      }
      
      // Create notification for employee
      await this.createNotification({
        user_id: overtimeRequest.user_id,
        title: 'Overtime Request Approved',
        message: `Your overtime request for ${overtimeRequest.date} (${overtimeRequest.approved_hours || overtimeRequest.requested_hours} hours) has been approved`,
        type: 'success',
        related_entity_type: 'overtime_request',
        related_entity_id: overtimeRequest.id,
        is_important: false,
        action_url: '/employee/overtime',
        action_text: 'View Details'
      });
      
      console.log('[NOTIFICATION] Overtime approval notification sent to employee:', employee.email);
      
    } catch (error) {
      console.error('[NOTIFICATION] Error sending overtime approval notification:', error);
    }
  }

  async sendOvertimeDenialNotification(overtimeRequest: any): Promise<void> {
    try {
      console.log('[NOTIFICATION] Sending overtime denial notification for:', overtimeRequest.id);
      
      // Get employee details
      const employeeResult = await query(
        'SELECT full_name, email FROM users WHERE id = $1',
        [overtimeRequest.user_id]
      );
      
      if (employeeResult.rows.length === 0) {
        console.error('[NOTIFICATION] Employee not found for overtime request:', overtimeRequest.user_id);
        return;
      }
      
      const employee = employeeResult.rows[0];
      
      // Check if denial notification already exists for this request
      const existingNotification = await query(
        'SELECT id FROM notifications WHERE user_id = $1 AND related_entity_type = $2 AND related_entity_id = $3 AND title = $4',
        [overtimeRequest.user_id, 'overtime_request', overtimeRequest.id, 'Overtime Request Denied']
      );
      
      if (existingNotification.rows.length > 0) {
        console.log('[NOTIFICATION] Denial notification already exists, skipping');
        return;
      }
      
      // Create notification for employee
      await this.createNotification({
        user_id: overtimeRequest.user_id,
        title: 'Overtime Request Denied',
        message: `Your overtime request for ${overtimeRequest.date} (${overtimeRequest.requested_hours} hours) has been denied`,
        type: 'warning',
        related_entity_type: 'overtime_request',
        related_entity_id: overtimeRequest.id,
        is_important: true,
        action_url: '/employee/overtime',
        action_text: 'View Details'
      });
      
      console.log('[NOTIFICATION] Overtime denial notification sent to employee:', employee.email);
      
    } catch (error) {
      console.error('[NOTIFICATION] Error sending overtime denial notification:', error);
    }
  }
}

// Export service instance
export const notificationService = new NotificationService();