/**
 * Leave Types
 * 
 * This module defines all TypeScript types and interfaces related to leave management
 * for the HR Management System.
 */

export interface LeaveType {
  id: string;
  name: string;
  description?: string;
  is_unlimited: boolean;
  default_days: number;
  is_gender_specific: boolean;
  applicable_gender?: 'male' | 'female';
  created_by?: string;
  created_at: Date;
  updated_at: Date;
}

export interface EmployeeLeaveBalance {
  id: string;
  user_id: string;
  leave_type_id: string;
  remaining_days: number;
  is_unlimited: boolean;
  year: number;
  
  // Soft Delete Fields
  is_active: boolean;
  deleted_by?: string;
  deleted_at?: Date;
  deletion_reason?: string;
  reactivated_by?: string;
  reactivated_at?: Date;
  
  // Timestamps
  created_at: Date;
  updated_at: Date;
}

export interface LeaveRequest {
  id: string;
  user_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  
  // Two-Step Approval Workflow
  status: 'pending_department_head' | 'approved_department_head' | 'approved_hr' | 'denied_department_head' | 'denied_hr';
  
  // Department Head Approval
  department_head_approved_by?: string;
  department_head_approved_at?: Date;
  department_head_comments?: string;
  
  // HR Approval
  hr_approved_by?: string;
  hr_approved_at?: Date;
  hr_comments?: string;
  
  // Timestamps
  created_at: Date;
  updated_at: Date;
}

export interface CreateLeaveTypeRequest {
  name: string;
  description?: string;
  is_unlimited: boolean;
  default_days?: number;
  is_gender_specific: boolean;
  applicable_gender?: 'male' | 'female';
  created_by: string;
}

export interface UpdateLeaveTypeRequest {
  name?: string;
  description?: string;
  is_unlimited?: boolean;
  default_days?: number;
  is_gender_specific?: boolean;
  applicable_gender?: 'male' | 'female';
}

export interface CreateLeaveRequestRequest {
  user_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface UpdateLeaveRequestRequest {
  status: 'approved_department_head' | 'approved_hr' | 'denied_department_head' | 'denied_hr';
  approved_by: string;
  comments?: string;
}

export interface CreateEmployeeLeaveBalanceRequest {
  user_id: string;
  leave_type_id: string;
  remaining_days?: number;
  is_unlimited: boolean;
  year: number;
}

export interface UpdateEmployeeLeaveBalanceRequest {
  remaining_days?: number;
  is_unlimited?: boolean;
}

export interface LeaveTypeResponse {
  success: boolean;
  data?: LeaveType;
  message: string;
  timestamp: string;
}

export interface LeaveTypesResponse {
  success: boolean;
  data?: LeaveType[];
  message: string;
  timestamp: string;
}

export interface LeaveRequestResponse {
  success: boolean;
  data?: LeaveRequest;
  message: string;
  timestamp: string;
}

export interface LeaveRequestsResponse {
  success: boolean;
  data?: LeaveRequest[];
  message: string;
  timestamp: string;
}

export interface EmployeeLeaveBalanceResponse {
  success: boolean;
  data?: EmployeeLeaveBalance;
  message: string;
  timestamp: string;
}

export interface EmployeeLeaveBalancesResponse {
  success: boolean;
  data?: EmployeeLeaveBalance[];
  message: string;
  timestamp: string;
}

export interface LeaveError {
  code: string;
  message: string;
  details?: any;
}

export interface LeaveRequestWithDetails extends LeaveRequest {
  leave_type?: LeaveType;
  employee?: {
    id: string;
    full_name: string;
    employee_id: string;
    department_name?: string;
  };
  department_head?: {
    id: string;
    full_name: string;
  };
  hr_approver?: {
    id: string;
    full_name: string;
  };
}

export interface LeaveBalanceWithDetails extends EmployeeLeaveBalance {
  leave_type?: LeaveType;
  employee?: {
    id: string;
    full_name: string;
    employee_id: string;
  };
}
