/**
 * Employee Types
 * 
 * This module defines all TypeScript types and interfaces related to employee management
 * for the HR Management System.
 */

export interface Employee {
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
  created_at: Date;
  updated_at: Date;
}

export interface EmployeeProfile extends Employee {
  department?: {
    id: string;
    name: string;
    description?: string;
  };
}

export interface CreateEmployeeRequest {
  email: string;
  full_name: string;
  position?: string;
  gender?: 'male' | 'female';
  role: 'hr' | 'department_head' | 'employee';
  department_id?: string;
  monthly_salary?: number;
  is_active?: boolean;
  email_verified?: boolean;
  password_reset_token?: string;
  password_reset_expires?: Date;
  setup_token?: string;
  setup_token_expires?: Date;
}

export interface UpdateEmployeeRequest {
  full_name?: string;
  position?: string;
  gender?: 'male' | 'female';
  department_id?: string;
  monthly_salary?: number;
  is_active?: boolean;
  email_verified?: boolean;
  password_reset_token?: string;
  password_reset_expires?: Date;
  setup_token?: string;
  setup_token_expires?: Date;
}

export interface EmployeeResponse {
  success: boolean;
  data?: EmployeeProfile;
  message: string;
  timestamp: string;
}

export interface EmployeesResponse {
  success: boolean;
  data?: EmployeeProfile[];
  message: string;
  timestamp: string;
}

export interface EmployeeError {
  code: string;
  message: string;
  details?: any;
}

export interface EmployeeIDGeneration {
  year: number;
  sequence: number;
  employee_id: string;
}
