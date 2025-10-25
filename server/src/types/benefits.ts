/**
 * Benefits Types
 * 
 * This module defines all TypeScript types and interfaces related to benefits management
 * for the HR Management System.
 */

export interface BenefitCategory {
  id: string;
  name: string;
  description?: string;
  created_at: Date;
  updated_at: Date;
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
  created_at: Date;
  updated_at: Date;
}

export interface EmployeeBenefit {
  id: string;
  user_id: string;
  benefit_type_id: string;
  is_active: boolean;
  assigned_by?: string;
  assigned_at: Date;
  removed_by?: string;
  removed_at?: Date;
  removal_reason?: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateBenefitCategoryRequest {
  name: string;
  description?: string;
}

export interface UpdateBenefitCategoryRequest {
  name?: string;
  description?: string;
}

export interface CreateBenefitTypeRequest {
  name: string;
  description?: string;
  category_id: string;
  value: number;
  frequency: 'monthly' | 'yearly';
  payment_month?: number;
  payment_day?: number;
  is_active: boolean;
  is_taxable: boolean;
  created_by: string;
}

export interface UpdateBenefitTypeRequest {
  name?: string;
  description?: string;
  category_id?: string;
  value?: number;
  frequency?: 'monthly' | 'yearly';
  payment_month?: number;
  payment_day?: number;
  is_active?: boolean;
  is_taxable?: boolean;
}

export interface CreateEmployeeBenefitRequest {
  user_id: string;
  benefit_type_id: string;
  assigned_by: string;
}

export interface UpdateEmployeeBenefitRequest {
  is_active?: boolean;
  removed_by?: string;
  removal_reason?: string;
}

export interface BenefitCategoryResponse {
  success: boolean;
  data?: BenefitCategory;
  message: string;
  timestamp: string;
}

export interface BenefitCategoriesResponse {
  success: boolean;
  data?: BenefitCategory[];
  message: string;
  timestamp: string;
}

export interface BenefitTypeResponse {
  success: boolean;
  data?: BenefitType;
  message: string;
  timestamp: string;
}

export interface BenefitTypesResponse {
  success: boolean;
  data?: BenefitType[];
  message: string;
  timestamp: string;
}

export interface EmployeeBenefitResponse {
  success: boolean;
  data?: EmployeeBenefit;
  message: string;
  timestamp: string;
}

export interface EmployeeBenefitsResponse {
  success: boolean;
  data?: EmployeeBenefit[];
  message: string;
  timestamp: string;
}

export interface BenefitError {
  code: string;
  message: string;
  details?: any;
}

export interface BenefitTypeWithDetails extends BenefitType {
  category?: BenefitCategory;
  created_by_user?: {
    id: string;
    full_name: string;
  };
}

export interface EmployeeBenefitWithDetails extends EmployeeBenefit {
  benefit_type?: BenefitTypeWithDetails;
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
