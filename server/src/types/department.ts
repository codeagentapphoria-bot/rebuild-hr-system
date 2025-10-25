/**
 * Department Types
 * 
 * This module defines all TypeScript types and interfaces related to department management
 * for the HR Management System.
 */

export interface Department {
  id: string;
  name: string;
  description?: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateDepartmentRequest {
  name: string;
  description?: string;
}

export interface UpdateDepartmentRequest {
  name?: string;
  description?: string;
}

export interface DepartmentResponse {
  success: boolean;
  data?: Department;
  message: string;
  timestamp: string;
}

export interface DepartmentsResponse {
  success: boolean;
  data?: Department[];
  message: string;
  timestamp: string;
}

export interface DepartmentError {
  code: string;
  message: string;
  details?: any;
}
