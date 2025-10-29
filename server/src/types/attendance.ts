/**
 * Attendance Types
 * 
 * This module defines all TypeScript types and interfaces related to attendance management
 * for the HR Management System.
 */

export interface AttendanceRecord {
  id: string;
  user_id: string;
  date: string;
  
  // Morning Session
  morning_login_time?: string;
  morning_logout_time?: string;
  morning_hours_worked: number;
  morning_late_deduction_hours: number;
  morning_login_captured_image?: string;
  morning_logout_captured_image?: string;
  
  // Afternoon Session
  afternoon_login_time?: string;
  afternoon_logout_time?: string;
  afternoon_hours_worked: number;
  afternoon_late_deduction_hours: number;
  afternoon_login_captured_image?: string;
  afternoon_logout_captured_image?: string;
  
  // Daily Totals
  total_hours_worked: number;
  total_late_deduction_hours: number;
  
  // Status and Leave Integration
  status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave';
  leave_request_id?: string;
  leave_type_name?: string;
  notes?: string;
  
  // Timestamps
  created_at: Date;
  updated_at: Date;
}

export interface OvertimeRequest {
  id: string;
  user_id: string;
  date: string;
  
  // Overtime Details
  requested_hours: number;
  approved_hours: number;
  start_time?: string;
  end_time?: string;
  
  // Request Details
  reason: string;
  
  // Approval Workflow
  status: 'pending' | 'approved' | 'denied';
  requested_by?: string;
  approved_by?: string;
  approved_at?: Date;
  approval_notes?: string;
  
  // Timestamps
  created_at: Date;
  updated_at: Date;
}

export interface TimeCorrectionRequest {
  id: string;
  user_id: string;
  attendance_record_id: string;
  correction_type: 'morning_in' | 'morning_out' | 'afternoon_in' | 'afternoon_out';
  requested_time: string;
  reason: string;
  
  // Approval Details
  approved_time?: string;
  status: 'pending' | 'approved' | 'denied';
  approved_by?: string;
  approved_at?: Date;
  approval_comments?: string;
  
  // Timestamps
  created_at: Date;
  updated_at: Date;
}

export interface AttendanceClockInRequest {
  user_id: string;
  session: 'morning' | 'afternoon';
  timestamp: Date;
  qrCodeHash?: string;
  morning_login_captured_image?: string;
  morning_logout_captured_image?: string;
  afternoon_login_captured_image?: string;
  afternoon_logout_captured_image?: string;
}

export interface AttendanceClockOutRequest {
  user_id: string;
  session: 'morning' | 'afternoon';
  timestamp: Date;
  morning_login_captured_image?: string;
  morning_logout_captured_image?: string;
  afternoon_login_captured_image?: string;
  afternoon_logout_captured_image?: string;
}

export interface CreateOvertimeRequest {
  user_id: string;
  date: string;
  requested_hours: number;
  start_time?: string;
  end_time?: string;
  reason: string;
  requested_by: string;
}

export interface CreateTimeCorrectionRequest {
  user_id: string;
  attendance_record_id: string;
  correction_type: 'morning_in' | 'morning_out' | 'afternoon_in' | 'afternoon_out';
  requested_time: string;
  reason: string;
}

export interface UpdateOvertimeRequest {
  approved_hours?: number;
  status: 'approved' | 'denied';
  approved_by: string;
  approval_notes?: string;
}

export interface UpdateTimeCorrectionRequest {
  approved_time?: string;
  status: 'approved' | 'denied';
  approved_by: string;
  approval_comments?: string;
}

export interface AttendanceResponse {
  success: boolean;
  data?: AttendanceRecord | {
    session: string;
    loginTime?: string;
    logoutTime?: string;
    hoursWorked?: number;
  } | {
    id: string;
    hours: number;
    reason: string;
    status: string;
  };
  message: string;
  timestamp: string;
}

export interface AttendancesResponse {
  success: boolean;
  data?: AttendanceRecord[];
  message: string;
  timestamp: string;
}

export interface OvertimeResponse {
  success: boolean;
  data?: OvertimeRequest;
  message: string;
  timestamp: string;
}

export interface OvertimesResponse {
  success: boolean;
  data?: OvertimeRequest[];
  message: string;
  timestamp: string;
}

export interface TimeCorrectionResponse {
  success: boolean;
  data?: TimeCorrectionRequest;
  message: string;
  timestamp: string;
}

export interface TimeCorrectionsResponse {
  success: boolean;
  data?: TimeCorrectionRequest[];
  message: string;
  timestamp: string;
}

export interface AttendanceError {
  code: string;
  message: string;
  details?: any;
}

export interface AttendanceCalculationResult {
  morning_hours_worked: number;
  morning_late_deduction_hours: number;
  afternoon_hours_worked: number;
  afternoon_late_deduction_hours: number;
  total_hours_worked: number;
  total_late_deduction_hours: number;
  status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave';
}

export interface DailyAttendanceData {
  date: string;
  morning_login_time?: string;
  morning_logout_time?: string;
  afternoon_login_time?: string;
  afternoon_logout_time?: string;
}
