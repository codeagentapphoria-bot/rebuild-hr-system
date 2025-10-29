// Database Schema Types - Aligned with server implementation

export interface User {
  id: string;
  email: string;
  full_name: string;
  position?: string;
  gender?: 'male' | 'female';
  role: 'hr' | 'department_head' | 'employee';
  department_id?: string;
  employee_id?: string;
  monthly_salary?: number;
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  department_id: string;
  role: 'hr' | 'department_head' | 'employee';
  position: string;
  hire_date: string;
  salary?: number;
  monthly_salary?: number; // Backend API field
  gender?: 'male' | 'female';
  date_of_birth?: string;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  employee_id?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Additional fields from API responses
  department_name?: string;
}

export interface DepartmentHead {
  id: string;
  email: string;
  full_name: string;
  position?: string;
  gender?: 'male' | 'female';
  role: 'department_head';
  department_id: string;
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecord {
  id: string;
  user_id: string;
  date: string;
  // Morning session
  morning_login_time?: string;
  morning_logout_time?: string;
  morning_hours_worked?: number;
  morning_late_deduction_hours?: number;
  morning_login_captured_image?: string;
  morning_logout_captured_image?: string;
  // Afternoon session
  afternoon_login_time?: string;
  afternoon_logout_time?: string;
  afternoon_hours_worked?: number;
  afternoon_late_deduction_hours?: number;
  afternoon_login_captured_image?: string;
  afternoon_logout_captured_image?: string;
  // Daily totals
  total_hours_worked?: number;
  total_late_deduction_hours?: number;
  // Legacy fields for backward compatibility
  clock_in_time?: string;
  clock_out_time?: string;
  total_hours?: number;
  overtime_hours?: number;
  is_late?: boolean;
  is_early_departure?: boolean;
  notes?: string;
  status?: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave';
  leave_request_id?: string;
  leave_type_name?: string;
  created_at: string;
  updated_at: string;
  employee_id?: string;
  department_name?: string;
}

export interface TimeCorrectionRequest {
  id: string;
  user_id: string;
  attendance_record_id: string;
  correction_type: 'morning_in' | 'morning_out' | 'afternoon_in' | 'afternoon_out';
  requested_time: string;
  reason: string;
  approved_time?: string;
  status: 'pending' | 'approved' | 'denied';
  approved_by?: string;
  approved_at?: string;
  approval_comments?: string;
  created_at: string;
  updated_at: string;
  // Additional fields from queries
  employee_name?: string;
  employee_id?: string;
  department_name?: string;
}

export interface LeaveType {
  id: string;
  name: string;
  description?: string;
  is_unlimited: boolean;
  default_days?: number;
  is_gender_specific: boolean;
  applicable_gender?: 'male' | 'female';
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequest {
  id: string;
  user_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: 'pending_department_head' | 'approved_department_head' | 'approved_hr' | 'denied_department_head' | 'denied_hr';
  department_head_approved_by?: string;
  department_head_approved_at?: string;
  department_head_comments?: string;
  hr_approved_by?: string;
  hr_approved_at?: string;
  hr_comments?: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeLeaveBalance {
  id: string;
  user_id: string;
  leave_type_id: string;
  year: number;
  total_days: number;
  used_days: number;
  remaining_days: number;
  is_unlimited: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  leave_type?: LeaveType;
  // Additional fields for display
  employee_name?: string;
  leave_type_name?: string;
}

export interface EmployeeLeaveBalanceResponse {
  success: boolean;
  message: string;
  data: {
    total_remaining: number;
    vacation_remaining: number;
    sick_remaining: number;
    emergency_remaining: number;
    maternity_remaining: number;
    paternity_remaining: number;
    balances: EmployeeLeaveBalance[];
  };
  timestamp: string;
}

export interface IDCard {
  id: string;
  employee_id: string;
  qr_code_data: string;
  qr_code_image_path?: string;
  id_card_image_path?: string;
  generated_by: string;
  generated_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Employee details for display
  full_name?: string;
  position?: string;
  department_name?: string;
}

export interface PayrollPeriod {
  id: string;
  period_name: string;
  start_date: string;
  end_date: string;
  total_working_days: number;
  total_working_hours: number;
  status: 'draft' | 'processing' | 'department_review' | 'hr_review' | 'approved' | 'distributed' | 'completed';
  generated_at?: string;
  completed_at?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface PayrollRecord {
  id: string;
  payroll_period_id: string;
  user_id: string;
  employee_name: string;
  employee_id_number: string;
  department_name: string;
  monthly_salary: number;
  total_worked_hours: number;
  total_overtime_hours: number;
  total_hours: number;
  gross_pay: number;
  total_benefits: number;
  total_deductions: number;
  net_pay: number;
  status: 'pending' | 'approved_by_department' | 'approved_by_hr' | 'hr_review_requested' | 'distributed';
  department_head_id?: string;
  department_head_approved_at?: string;
  department_head_notes?: string;
  hr_approved_at?: string;
  distributed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface BenefitCategory {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface BenefitType {
  id: string;
  name: string;
  description?: string;
  category_id: string;
  value: number;
  frequency: 'monthly' | 'yearly';
  payment_month?: number;
  payment_day?: number;
  is_active: boolean;
  is_taxable: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface DeductionCategory {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface DeductionType {
  id: string;
  name: string;
  description?: string;
  category_id: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeBenefit {
  id: string;
  user_id: string;
  benefit_type_id: string;
  is_active: boolean;
  assigned_by?: string;
  assigned_at: string;
  removed_by?: string;
  removed_at?: string;
  removal_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeDeduction {
  id: string;
  user_id: string;
  deduction_type_id: string;
  original_amount: number;
  remaining_balance: number;
  monthly_deduction: number;
  is_active: boolean;
  loan_start_date: string;
  loan_end_date?: string;
  last_payment_date?: string;
  assigned_by?: string;
  assigned_at: string;
  removed_by?: string;
  removed_at?: string;
  removal_reason?: string;
  created_at: string;
  updated_at: string;
}

// Form Types
export interface LoginFormData {
  email: string;
  password: string;
  remember_me?: boolean;
}

export interface UserRegistrationFormData {
  email: string;
  password: string;
  full_name: string;
  position: string;
  gender?: 'male' | 'female';
  role: 'hr' | 'department_head' | 'employee';
  department_id: string;
  employee_id?: string;
  monthly_salary?: number;
}

export interface DepartmentFormData {
  name: string;
  description?: string;
}

export interface LeaveRequestFormData {
  user_id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Auth Types
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  rememberMe?: boolean;
}

// Navigation Types
export interface NavigationItem {
  path: string;
  label: string;
  icon: string;
  roles?: string[];
}

export interface Kiosk {
  id: string;
  name: string;
  location?: string | null;
  api_key: string;
  is_active: boolean;
  last_seen_at?: string | null;
  last_ip_address?: string | null;
  created_at: string;
  updated_at: string;
}
