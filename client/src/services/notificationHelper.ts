import { api } from '../services/api';
import { NotificationTemplates, formatNotificationMessage } from '../types/notification';

export class NotificationHelper {
  /**
   * Create notification for leave request submitted
   */
  static async notifyLeaveRequestSubmitted(
    employeeName: string,
    departmentHeadId: string,
    leaveRequestId: string
  ) {
    try {
      const template = NotificationTemplates.LEAVE_REQUEST_SUBMITTED;
      const message = formatNotificationMessage(template.message, { employeeName });
      
      await api.notifications.create({
        user_id: departmentHeadId,
        title: template.title,
        message,
        type: template.type,
        related_entity_type: 'leave_request',
        related_entity_id: leaveRequestId,
        action_url: `/department-head/leave-requests`,
        action_text: template.action_text
      });
    } catch (error) {
      console.error('Failed to create leave request notification:', error);
    }
  }

  /**
   * Create notification for leave request approved by department head
   */
  static async notifyLeaveRequestDepartmentApproved(
    employeeName: string,
    hrUserId: string,
    leaveRequestId: string
  ) {
    try {
      const template = NotificationTemplates.LEAVE_REQUEST_DEPARTMENT_APPROVED;
      const message = formatNotificationMessage(template.message, { employeeName });
      
      await api.notifications.create({
        user_id: hrUserId,
        title: template.title,
        message,
        type: template.type,
        related_entity_type: 'leave_request',
        related_entity_id: leaveRequestId,
        action_url: `/hr/leave-requests`,
        action_text: template.action_text
      });
    } catch (error) {
      console.error('Failed to create leave request department approval notification:', error);
    }
  }

  /**
   * Create notification for leave request approved by HR
   */
  static async notifyLeaveRequestHRApproved(
    employeeId: string,
    leaveRequestId: string
  ) {
    try {
      const template = NotificationTemplates.LEAVE_REQUEST_HR_APPROVED;
      
      await api.notifications.create({
        user_id: employeeId,
        title: template.title,
        message: template.message,
        type: template.type,
        related_entity_type: 'leave_request',
        related_entity_id: leaveRequestId,
        action_url: `/employee/leave-requests`,
        action_text: template.action_text
      });
    } catch (error) {
      console.error('Failed to create leave request HR approval notification:', error);
    }
  }

  /**
   * Create notification for leave request denied
   */
  static async notifyLeaveRequestDenied(
    employeeId: string,
    approverRole: string,
    leaveRequestId: string
  ) {
    try {
      const template = NotificationTemplates.LEAVE_REQUEST_DENIED;
      const message = formatNotificationMessage(template.message, { approverRole });
      
      await api.notifications.create({
        user_id: employeeId,
        title: template.title,
        message,
        type: template.type,
        related_entity_type: 'leave_request',
        related_entity_id: leaveRequestId,
        action_url: `/employee/leave-requests`,
        action_text: template.action_text
      });
    } catch (error) {
      console.error('Failed to create leave request denial notification:', error);
    }
  }

  /**
   * Create notification for time correction request submitted
   */
  static async notifyTimeCorrectionRequested(
    employeeName: string,
    departmentHeadId: string,
    timeCorrectionRequestId: string
  ) {
    try {
      const template = NotificationTemplates.TIME_CORRECTION_REQUESTED;
      const message = formatNotificationMessage(template.message, { employeeName });
      
      await api.notifications.create({
        user_id: departmentHeadId,
        title: template.title,
        message,
        type: template.type,
        related_entity_type: 'time_correction_request',
        related_entity_id: timeCorrectionRequestId,
        action_url: `/department-head/time-corrections`,
        action_text: template.action_text
      });
    } catch (error) {
      console.error('Failed to create time correction request notification:', error);
    }
  }

  /**
   * Create notification for time correction approved
   */
  static async notifyTimeCorrectionApproved(
    employeeId: string,
    timeCorrectionRequestId: string
  ) {
    try {
      const template = NotificationTemplates.TIME_CORRECTION_APPROVED;
      
      await api.notifications.create({
        user_id: employeeId,
        title: template.title,
        message: template.message,
        type: template.type,
        related_entity_type: 'time_correction_request',
        related_entity_id: timeCorrectionRequestId,
        action_url: `/employee/time-corrections`,
        action_text: template.action_text
      });
    } catch (error) {
      console.error('Failed to create time correction approval notification:', error);
    }
  }

  /**
   * Create notification for time correction denied
   */
  static async notifyTimeCorrectionDenied(
    employeeId: string,
    timeCorrectionRequestId: string
  ) {
    try {
      const template = NotificationTemplates.TIME_CORRECTION_DENIED;
      
      await api.notifications.create({
        user_id: employeeId,
        title: template.title,
        message: template.message,
        type: template.type,
        related_entity_type: 'time_correction_request',
        related_entity_id: timeCorrectionRequestId,
        action_url: `/employee/time-corrections`,
        action_text: template.action_text
      });
    } catch (error) {
      console.error('Failed to create time correction denial notification:', error);
    }
  }

  /**
   * Create notification for payroll generated
   */
  static async notifyPayrollGenerated(
    period: string,
    departmentHeadIds: string[]
  ) {
    try {
      const template = NotificationTemplates.PAYROLL_GENERATED;
      const message = formatNotificationMessage(template.message, { period });
      
      await api.notifications.createBulk({
        user_ids: departmentHeadIds,
        title: template.title,
        message,
        type: template.type,
        action_url: `/department-head/payroll-review`,
        action_text: template.action_text,
        is_important: true
      });
    } catch (error) {
      console.error('Failed to create payroll generated notification:', error);
    }
  }

  /**
   * Create notification for payroll approved
   */
  static async notifyPayrollApproved(
    period: string,
    hrUserId: string
  ) {
    try {
      const template = NotificationTemplates.PAYROLL_APPROVED;
      const message = formatNotificationMessage(template.message, { period });
      
      await api.notifications.create({
        user_id: hrUserId,
        title: template.title,
        message,
        type: template.type,
        action_url: `/hr/payroll`,
        action_text: template.action_text
      });
    } catch (error) {
      console.error('Failed to create payroll approval notification:', error);
    }
  }

  /**
   * Create notification for payroll distributed
   */
  static async notifyPayrollDistributed(
    period: string,
    employeeIds: string[]
  ) {
    try {
      const template = NotificationTemplates.PAYROLL_DISTRIBUTED;
      const message = formatNotificationMessage(template.message, { period });
      
      await api.notifications.createBulk({
        user_ids: employeeIds,
        title: template.title,
        message,
        type: template.type,
        action_url: `/employee/payroll`,
        action_text: template.action_text
      });
    } catch (error) {
      console.error('Failed to create payroll distributed notification:', error);
    }
  }

  /**
   * Create system notification
   */
  static async notifySystem(
    title: string,
    message: string,
    userIds?: string[],
    isImportant: boolean = false
  ) {
    try {
      if (userIds && userIds.length > 0) {
        await api.notifications.createBulk({
          user_ids: userIds,
          title,
          message,
          type: 'system',
          is_important: isImportant
        });
      } else {
        // Notify all users
        await api.notifications.notifyDepartmentHeads({
          title,
          message,
          type: 'system',
          is_important: isImportant
        });
        
        await api.notifications.notifyHRUsers({
          title,
          message,
          type: 'system',
          is_important: isImportant
        });
      }
    } catch (error) {
      console.error('Failed to create system notification:', error);
    }
  }
}
