/**
 * Payroll Types
 * 
 * This module defines all TypeScript types and interfaces related to payroll management
 * for the HR Management System.
 */

export interface PayrollPeriod {
  id: string;
  period_name: string;
  start_date: string;
  end_date: string;
  total_working_days: number;
  total_working_hours: number;
  status: 'draft' | 'processing' | 'department_review' | 'hr_review' | 'approved' | 'distributed' | 'completed';
  generated_at?: Date;
  completed_at?: Date;
  created_by?: string;
  created_at: Date;
  updated_at: Date;
}

export interface PayrollRecord {
  id: string;
  payroll_period_id: string;
  user_id: string;
  
  // Basic Information
  employee_name: string;
  employee_id_number: string;
  department_name: string;
  
  // Salary Information
  monthly_salary: number;
  total_worked_hours: number;
  total_overtime_hours: number;
  total_hours: number;
  
  // Payroll Calculations
  gross_pay: number;
  total_benefits: number;
  total_deductions: number;
  net_pay: number;
  
  // Status and Approval
  status: 'pending' | 'approved_by_department' | 'approved_by_hr' | 'distributed';
  department_head_id?: string;
  department_head_approved_at?: Date;
  hr_approved_at?: Date;
  distributed_at?: Date;
  
  // Timestamps
  created_at: Date;
  updated_at: Date;
}

export interface PayrollBenefit {
  id: string;
  payroll_record_id: string;
  benefit_type_id: string;
  
  // Benefit Details
  benefit_name: string;
  benefit_category: string;
  benefit_amount: number;
  
  // Timestamps
  created_at: Date;
}

export interface PayrollDeduction {
  id: string;
  payroll_record_id: string;
  deduction_type_id: string;
  
  // Deduction Details
  deduction_name: string;
  deduction_category: string;
  deduction_amount: number;
  
  // Timestamps
  created_at: Date;
}

export interface PayrollHistory {
  id: string;
  payroll_period_id: string;
  action: 'generated' | 'department_approved' | 'hr_approved' | 'distributed' | 'reprocessed';
  performed_by?: string;
  performed_at: Date;
  notes?: string;
}

export interface CreatePayrollPeriodRequest {
  period_name: string;
  start_date: string;
  end_date: string;
  total_working_days: number;
  total_working_hours: number;
  created_by: string;
}

export interface UpdatePayrollPeriodRequest {
  period_name?: string;
  start_date?: string;
  end_date?: string;
  total_working_days?: number;
  total_working_hours?: number;
  status?: 'draft' | 'processing' | 'department_review' | 'hr_review' | 'approved' | 'distributed' | 'completed';
  generated_at?: Date;
  completed_at?: Date;
}

export interface CreatePayrollRecordRequest {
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
  department_head_id?: string;
}

export interface UpdatePayrollRecordRequest {
  total_worked_hours?: number;
  total_overtime_hours?: number;
  total_hours?: number;
  gross_pay?: number;
  total_benefits?: number;
  total_deductions?: number;
  net_pay?: number;
  status?: 'pending' | 'approved_by_department' | 'approved_by_hr' | 'distributed';
  department_head_id?: string;
  department_head_approved_at?: Date;
  hr_approved_at?: Date;
  distributed_at?: Date;
}

export interface PayrollPeriodResponse {
  success: boolean;
  data?: PayrollPeriod;
  message: string;
  timestamp: string;
}

export interface PayrollPeriodsResponse {
  success: boolean;
  data?: PayrollPeriod[];
  message: string;
  timestamp: string;
}

export interface PayrollRecordResponse {
  success: boolean;
  data?: PayrollRecord;
  message: string;
  timestamp: string;
}

export interface PayrollRecordsResponse {
  success: boolean;
  data?: PayrollRecord[];
  message: string;
  timestamp: string;
}

export interface PayrollBenefitResponse {
  success: boolean;
  data?: PayrollBenefit;
  message: string;
  timestamp: string;
}

export interface PayrollBenefitsResponse {
  success: boolean;
  data?: PayrollBenefit[];
  message: string;
  timestamp: string;
}

export interface PayrollDeductionResponse {
  success: boolean;
  data?: PayrollDeduction;
  message: string;
  timestamp: string;
}

export interface PayrollDeductionsResponse {
  success: boolean;
  data?: PayrollDeduction[];
  message: string;
  timestamp: string;
}

export interface PayrollHistoryResponse {
  success: boolean;
  data?: PayrollHistory;
  message: string;
  timestamp: string;
}

export interface PayrollHistoriesResponse {
  success: boolean;
  data?: PayrollHistory[];
  message: string;
  timestamp: string;
}

export interface PayrollError {
  code: string;
  message: string;
  details?: any;
}

export interface PayrollPeriodWithDetails extends PayrollPeriod {
  created_by_user?: {
    id: string;
    full_name: string;
  };
  payroll_records?: PayrollRecord[];
  payroll_histories?: PayrollHistory[];
}

export interface PayrollRecordWithDetails extends PayrollRecord {
  payroll_period?: PayrollPeriod;
  employee?: {
    id: string;
    full_name: string;
    employee_id: string;
    department_name: string;
  };
  department_head?: {
    id: string;
    full_name: string;
  };
  payroll_benefits?: PayrollBenefit[];
  payroll_deductions?: PayrollDeduction[];
}

export interface PayrollBenefitWithDetails extends PayrollBenefit {
  payroll_record?: PayrollRecordWithDetails;
  benefit_type?: {
    id: string;
    name: string;
    category_name: string;
  };
}

export interface PayrollDeductionWithDetails extends PayrollDeduction {
  payroll_record?: PayrollRecordWithDetails;
  deduction_type?: {
    id: string;
    name: string;
    category_name: string;
  };
}

export interface PayrollHistoryWithDetails extends PayrollHistory {
  payroll_period?: PayrollPeriod;
  performed_by_user?: {
    id: string;
    full_name: string;
  };
}

export interface PayrollGenerationRequest {
  period_name: string;
  start_date: string;
  end_date: string;
  created_by: string;
}

export interface PayrollApprovalRequest {
  payroll_period_id: string;
  approved_by: string;
  notes?: string;
}

export interface PayrollDistributionRequest {
  payroll_period_id: string;
  distributed_by: string;
  notes?: string;
}
