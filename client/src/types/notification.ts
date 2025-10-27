// Notification types for frontend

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
  | 'time_correction'
  | 'payroll'
  | 'system'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

export type RelatedEntityType = 
  | 'leave_request'
  | 'time_correction_request'
  | 'payroll_record'
  | 'employee'
  | 'department';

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

export interface UnreadCountResponse {
  success: boolean;
  data: { unread_count: number };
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

// Helper function to get notification icon based on type
export const getNotificationIcon = (type: NotificationType): string => {
  switch (type) {
    case 'leave_request':
      return '📅';
    case 'time_correction':
      return '⏰';
    case 'payroll':
      return '💰';
    case 'system':
      return '⚙️';
    case 'success':
      return '✅';
    case 'warning':
      return '⚠️';
    case 'error':
      return '❌';
    case 'info':
    default:
      return 'ℹ️';
  }
};

// Helper function to get notification color based on type
export const getNotificationColor = (type: NotificationType): string => {
  switch (type) {
    case 'success':
      return 'text-green-600';
    case 'warning':
      return 'text-yellow-600';
    case 'error':
      return 'text-red-600';
    case 'leave_request':
      return 'text-blue-600';
    case 'time_correction':
      return 'text-purple-600';
    case 'payroll':
      return 'text-indigo-600';
    case 'system':
      return 'text-gray-600';
    case 'info':
    default:
      return 'text-gray-600';
  }
};
