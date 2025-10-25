/**
 * Deductions Types
 * 
 * This module defines all TypeScript types and interfaces related to deductions management
 * for the HR Management System.
 */

export interface DeductionCategory {
  id: string;
  name: string;
  description?: string;
  created_at: Date;
  updated_at: Date;
}

export interface DeductionType {
  id: string;
  name: string;
  description?: string;
  category_id: string;
  is_active: boolean;
  created_by?: string;
  created_at: Date;
  updated_at: Date;
}

export interface EmployeeDeduction {
  id: string;
  user_id: string;
  deduction_type_id: string;
  
  // Loan Details
  original_amount: number;
  remaining_balance: number;
  monthly_deduction: number;
  
  // Status and Tracking
  is_active: boolean;
  loan_start_date: string;
  loan_end_date?: string;
  last_payment_date?: string;
  
  // Assignment Details
  assigned_by?: string;
  assigned_at: Date;
  removed_by?: string;
  removed_at?: Date;
  removal_reason?: string;
  
  // Timestamps
  created_at: Date;
  updated_at: Date;
}

export interface DeductionPayment {
  id: string;
  employee_deduction_id: string;
  payroll_period_id?: string;
  
  // Payment Details
  payment_amount: number;
  payment_date: string;
  remaining_balance_after: number;
  
  // Timestamps
  created_at: Date;
}

export interface CreateDeductionCategoryRequest {
  name: string;
  description?: string;
}

export interface UpdateDeductionCategoryRequest {
  name?: string;
  description?: string;
}

export interface CreateDeductionTypeRequest {
  name: string;
  description?: string;
  category_id: string;
  is_active: boolean;
  created_by: string;
}

export interface UpdateDeductionTypeRequest {
  name?: string;
  description?: string;
  category_id?: string;
  is_active?: boolean;
}

export interface CreateEmployeeDeductionRequest {
  user_id: string;
  deduction_type_id: string;
  original_amount: number;
  remaining_balance: number;
  monthly_deduction: number;
  loan_start_date: string;
  loan_end_date?: string;
  assigned_by: string;
}

export interface UpdateEmployeeDeductionRequest {
  original_amount?: number;
  remaining_balance?: number;
  monthly_deduction?: number;
  loan_start_date?: string;
  loan_end_date?: string;
  last_payment_date?: string;
  is_active?: boolean;
  removed_by?: string;
  removal_reason?: string;
}

export interface CreateDeductionPaymentRequest {
  employee_deduction_id: string;
  payroll_period_id?: string;
  payment_amount: number;
  payment_date: string;
  remaining_balance_after: number;
}

export interface DeductionCategoryResponse {
  success: boolean;
  data?: DeductionCategory;
  message: string;
  timestamp: string;
}

export interface DeductionCategoriesResponse {
  success: boolean;
  data?: DeductionCategory[];
  message: string;
  timestamp: string;
}

export interface DeductionTypeResponse {
  success: boolean;
  data?: DeductionType;
  message: string;
  timestamp: string;
}

export interface DeductionTypesResponse {
  success: boolean;
  data?: DeductionType[];
  message: string;
  timestamp: string;
}

export interface EmployeeDeductionResponse {
  success: boolean;
  data?: EmployeeDeduction;
  message: string;
  timestamp: string;
}

export interface EmployeeDeductionsResponse {
  success: boolean;
  data?: EmployeeDeduction[];
  message: string;
  timestamp: string;
}

export interface DeductionPaymentResponse {
  success: boolean;
  data?: DeductionPayment;
  message: string;
  timestamp: string;
}

export interface DeductionPaymentsResponse {
  success: boolean;
  data?: DeductionPayment[];
  message: string;
  timestamp: string;
}

export interface DeductionError {
  code: string;
  message: string;
  details?: any;
}

export interface DeductionTypeWithDetails extends DeductionType {
  category?: DeductionCategory;
  created_by_user?: {
    id: string;
    full_name: string;
  };
}

export interface EmployeeDeductionWithDetails extends EmployeeDeduction {
  deduction_type?: DeductionTypeWithDetails;
  employee?: {
    id: string;
    full_name: string;
    employee_id: string;
    department_name?: string;
  };
  assigned_by_user?: {
    id: string;
    full_name: string;
  };
  removed_by_user?: {
    id: string;
    full_name: string;
  };
}

export interface DeductionPaymentWithDetails extends DeductionPayment {
  employee_deduction?: EmployeeDeductionWithDetails;
  payroll_period?: {
    id: string;
    period_name: string;
    start_date: string;
    end_date: string;
  };
}
