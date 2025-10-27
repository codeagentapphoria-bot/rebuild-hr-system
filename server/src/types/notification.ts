// Notification types and interfaces

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  related_entity_type?: RelatedEntityType;
  related_entity_id?: string;
  is_read: boolean;
  is_important: boolean;
  action_url?: string;
  action_text?: string;
  created_at: string;
  read_at?: string;
}

export type NotificationType = 
  | 'leave_request'
  | 'overtime_request'
  | 'time_correction'
  | 'payroll'
  | 'system'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

export type RelatedEntityType = 
  | 'leave_request'
  | 'overtime_request'
  | 'time_correction_request'
  | 'payroll_record'
  | 'employee'
  | 'department';

export interface CreateNotificationData {
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  related_entity_type?: RelatedEntityType;
  related_entity_id?: string;
  is_important?: boolean;
  action_url?: string;
  action_text?: string;
}

export interface NotificationResponse {
  success: boolean;
  data: Notification;
  message: string;
  timestamp: string;
}

export interface NotificationsResponse {
  success: boolean;
  data: {
    notifications: Notification[];
    unread_count: number;
    total_count: number;
  };
  message: string;
  timestamp: string;
}

// Notification templates for different scenarios
export const NotificationTemplates = {
  // Leave Management Notifications
  LEAVE_REQUEST_SUBMITTED: {
    title: 'New Leave Request',
    message: 'New leave request from {employeeName}',
    type: 'leave_request' as NotificationType,
    action_text: 'Review Request'
  },
  
  LEAVE_REQUEST_DEPARTMENT_APPROVED: {
    title: 'Leave Request Approved by Department Head',
    message: 'Leave request from {employeeName} has been approved by department head',
    type: 'leave_request' as NotificationType,
    action_text: 'Review Request'
  },
  
  LEAVE_REQUEST_HR_APPROVED: {
    title: 'Leave Request Approved',
    message: 'Your leave request has been approved by HR',
    type: 'success' as NotificationType,
    action_text: 'View Details'
  },
  
  LEAVE_REQUEST_DENIED: {
    title: 'Leave Request Denied',
    message: 'Your leave request has been denied by {approverRole}',
    type: 'warning' as NotificationType,
    action_text: 'View Details'
  },
  
  // Time Correction Notifications
  TIME_CORRECTION_REQUESTED: {
    title: 'New Time Correction Request',
    message: 'Time correction request from {employeeName}',
    type: 'time_correction' as NotificationType,
    action_text: 'Review Request'
  },
  
  TIME_CORRECTION_APPROVED: {
    title: 'Time Correction Approved',
    message: 'Your time correction request has been approved',
    type: 'success' as NotificationType,
    action_text: 'View Details'
  },
  
  TIME_CORRECTION_DENIED: {
    title: 'Time Correction Denied',
    message: 'Your time correction request has been denied',
    type: 'warning' as NotificationType,
    action_text: 'View Details'
  },
  
  // Payroll Notifications
  PAYROLL_GENERATED: {
    title: 'Payroll Generated',
    message: 'Payroll for {period} has been generated',
    type: 'payroll' as NotificationType,
    action_text: 'Review Payroll'
  },
  
  PAYROLL_APPROVED: {
    title: 'Payroll Approved',
    message: 'Department payroll has been approved',
    type: 'success' as NotificationType,
    action_text: 'View Payroll'
  },
  
  PAYROLL_DISTRIBUTED: {
    title: 'Payroll Distributed',
    message: 'Your paystub for {period} is now available',
    type: 'success' as NotificationType,
    action_text: 'Download Paystub'
  },
  
  // System Notifications
  SYSTEM_MAINTENANCE: {
    title: 'System Maintenance',
    message: 'Scheduled system maintenance will occur on {date}',
    type: 'system' as NotificationType,
    action_text: 'Learn More'
  },
  
  PASSWORD_RESET: {
    title: 'Password Reset',
    message: 'Your password has been successfully reset',
    type: 'success' as NotificationType,
    action_text: 'Login'
  },
  
  ACCOUNT_CREATED: {
    title: 'Account Created',
    message: 'Your account has been created successfully',
    type: 'success' as NotificationType,
    action_text: 'Setup Password'
  }
};

// Helper function to format notification messages
export const formatNotificationMessage = (
  template: string,
  variables: Record<string, string>
): string => {
  let message = template;
  Object.entries(variables).forEach(([key, value]) => {
    message = message.replace(`{${key}}`, value);
  });
  return message;
};
