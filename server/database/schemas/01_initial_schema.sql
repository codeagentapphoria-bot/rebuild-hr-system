-- ===========================================
-- HR Management System - Database Schema
-- ===========================================
-- This file contains the complete database schema for the HR Management System
-- Created: 2025-01-15
-- Version: 1.0.0

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- CORE TABLES
-- ===========================================

-- Departments Table
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    department_head_id UUID,
    created_by UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_departments_head FOREIGN KEY (department_head_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_departments_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Users Table (HR, Department Head, Employee)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    position VARCHAR(255), -- Employee position (e.g., "Software Engineer", "Manager")
    role VARCHAR(20) NOT NULL, -- 'hr', 'department_head', 'employee'
    department_id UUID,
    employee_id VARCHAR(50) UNIQUE, -- Only for employees (format: EMP-YEAR-0000001)
    monthly_salary DECIMAL(12,2), -- Only for employees
    is_active BOOLEAN DEFAULT TRUE,
    email_verified BOOLEAN DEFAULT FALSE,
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP,
    setup_token VARCHAR(255), -- For initial account setup
    setup_token_expires TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_users_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    CONSTRAINT chk_users_role CHECK (role IN ('hr', 'department_head', 'employee')),
    CONSTRAINT chk_users_employee_id CHECK (role = 'employee' OR employee_id IS NULL),
    CONSTRAINT chk_users_salary CHECK (role = 'employee' OR monthly_salary IS NULL)
);

-- Add foreign key constraint for departments table after users table is created
ALTER TABLE departments ADD CONSTRAINT fk_departments_head FOREIGN KEY (department_head_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE departments ADD CONSTRAINT fk_departments_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

-- ID Cards Table
CREATE TABLE id_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    qr_code_data VARCHAR(255) NOT NULL, -- Employee ID encoded in QR
    qr_code_image_path VARCHAR(500), -- Path to QR code image
    id_card_image_path VARCHAR(500), -- Path to generated ID card
    generated_by UUID,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Constraints
    CONSTRAINT fk_id_cards_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_id_cards_generated_by FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT uk_id_cards_employee UNIQUE(employee_id)
);

-- ===========================================
-- ATTENDANCE SYSTEM
-- ===========================================

-- Attendance Records Table
CREATE TABLE attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    date DATE NOT NULL,
    
    -- Morning Session
    morning_login_time TIME,
    morning_logout_time TIME,
    morning_hours_worked DECIMAL(4,2) DEFAULT 0,
    morning_late_deduction_hours DECIMAL(4,2) DEFAULT 0,
    
    -- Afternoon Session  
    afternoon_login_time TIME,
    afternoon_logout_time TIME,
    afternoon_hours_worked DECIMAL(4,2) DEFAULT 0,
    afternoon_late_deduction_hours DECIMAL(4,2) DEFAULT 0,
    
    -- Daily Totals
    total_hours_worked DECIMAL(4,2) DEFAULT 0,
    total_late_deduction_hours DECIMAL(4,2) DEFAULT 0,
    
    -- Status and Corrections
    status VARCHAR(20) DEFAULT 'present', -- present, late, absent, half_day, on_leave
    is_corrected BOOLEAN DEFAULT FALSE,
    correction_count INTEGER DEFAULT 0,
    leave_request_id UUID,
    leave_type_name VARCHAR(100),
    notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT uk_attendance_employee_date UNIQUE(employee_id, date),
    CONSTRAINT chk_attendance_morning_hours CHECK (morning_hours_worked >= 0 AND morning_hours_worked <= 4),
    CONSTRAINT chk_attendance_afternoon_hours CHECK (afternoon_hours_worked >= 0 AND afternoon_hours_worked <= 4),
    CONSTRAINT chk_attendance_total_hours CHECK (total_hours_worked >= 0 AND total_hours_worked <= 8),
    CONSTRAINT chk_attendance_status CHECK (status IN ('present', 'late', 'absent', 'half_day', 'on_leave')),
    CONSTRAINT fk_attendance_leave_request FOREIGN KEY (leave_request_id) REFERENCES leave_requests(id) ON DELETE SET NULL
);

-- Overtime Requests Table
CREATE TABLE overtime_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    date DATE NOT NULL,
    
    -- Overtime Details
    requested_hours DECIMAL(4,2) NOT NULL,
    approved_hours DECIMAL(4,2) DEFAULT 0,
    
    -- Request Details
    reason TEXT NOT NULL,
    start_time TIME,
    end_time TIME,
    
    -- Approval Workflow
    status VARCHAR(20) DEFAULT 'pending', -- pending, approved, denied
    requested_by UUID,
    approved_by UUID,
    approved_at TIMESTAMP,
    approval_notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_overtime_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_overtime_requested_by FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_overtime_approved_by FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_overtime_requested_hours CHECK (requested_hours > 0 AND requested_hours <= 12),
    CONSTRAINT chk_overtime_approved_hours CHECK (approved_hours >= 0 AND approved_hours <= requested_hours),
    CONSTRAINT chk_overtime_status CHECK (status IN ('pending', 'approved', 'denied'))
);

-- Time Correction Requests Table
CREATE TABLE time_correction_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    date DATE NOT NULL,
    
    -- Correction Details
    correction_type VARCHAR(20) NOT NULL, -- morning_in, morning_out, afternoon_in, afternoon_out
    requested_time TIME NOT NULL,
    reason TEXT NOT NULL,
    
    -- Approval Details
    approved_time TIME, -- Final approved time (may be modified by department head)
    status VARCHAR(20) DEFAULT 'pending', -- pending, approved, denied
    approved_by UUID,
    approved_at TIMESTAMP,
    approval_comments TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_time_correction_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_time_correction_approved_by FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_time_correction_type CHECK (correction_type IN ('morning_in', 'morning_out', 'afternoon_in', 'afternoon_out')),
    CONSTRAINT chk_time_correction_status CHECK (status IN ('pending', 'approved', 'denied')),
    CONSTRAINT chk_time_correction_time CHECK (requested_time >= '08:00:00' AND requested_time <= '17:00:00'),
    CONSTRAINT uk_time_correction_employee_date_type UNIQUE(employee_id, date, correction_type)
);

-- ===========================================
-- LEAVE MANAGEMENT SYSTEM
-- ===========================================

-- Leave Types Table
CREATE TABLE leave_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_unlimited BOOLEAN DEFAULT FALSE,
    default_days INTEGER DEFAULT 0, -- Only used if is_unlimited = FALSE
    is_gender_specific BOOLEAN DEFAULT FALSE,
    applicable_gender VARCHAR(10), -- 'male', 'female', or NULL
    created_by UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_leave_types_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_leave_types_unlimited CHECK (is_unlimited = TRUE OR default_days > 0),
    CONSTRAINT chk_leave_types_gender CHECK (applicable_gender IN ('male', 'female') OR applicable_gender IS NULL)
);

-- Employee Leave Balances Table
CREATE TABLE employee_leave_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    leave_type_id UUID NOT NULL,
    remaining_days INTEGER DEFAULT 0,
    is_unlimited BOOLEAN DEFAULT FALSE,
    year INTEGER NOT NULL, -- For annual reset tracking
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_employee_leave_balances_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_leave_balances_leave_type FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
    CONSTRAINT uk_employee_leave_balances_employee_type_year UNIQUE(employee_id, leave_type_id, year),
    CONSTRAINT chk_employee_leave_balances_unlimited CHECK (is_unlimited = TRUE OR remaining_days >= 0)
);

-- Leave Requests Table
CREATE TABLE leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    leave_type_id UUID NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days INTEGER NOT NULL, -- Calculated excluding weekends
    reason TEXT NOT NULL,
    
    -- Approval Workflow (Two-step: Department Head → HR)
    status VARCHAR(30) DEFAULT 'pending_department_head',
    department_head_approved_by UUID,
    department_head_approved_at TIMESTAMP,
    department_head_comments TEXT,
    
    hr_approved_by UUID,
    hr_approved_at TIMESTAMP,
    hr_comments TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_leave_requests_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_leave_requests_leave_type FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
    CONSTRAINT fk_leave_requests_department_head FOREIGN KEY (department_head_approved_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_leave_requests_hr FOREIGN KEY (hr_approved_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_leave_requests_dates CHECK (start_date <= end_date),
    CONSTRAINT chk_leave_requests_days CHECK (total_days > 0),
    CONSTRAINT chk_leave_requests_status CHECK (status IN ('pending_department_head', 'approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr')),
    CONSTRAINT chk_leave_requests_past_date CHECK (end_date >= CURRENT_DATE - INTERVAL '7 days') -- Cannot request more than 1 week in past
);

-- ===========================================
-- BENEFITS MANAGEMENT SYSTEM
-- ===========================================

-- Benefit Categories Table
CREATE TABLE benefit_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Benefit Types Table
CREATE TABLE benefit_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    category_id UUID NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    frequency VARCHAR(20) NOT NULL, -- 'monthly', 'yearly'
    payment_month INTEGER, -- For yearly benefits (1-12)
    payment_day INTEGER, -- For yearly benefits (1-31)
    is_active BOOLEAN DEFAULT TRUE,
    is_taxable BOOLEAN DEFAULT FALSE,
    created_by UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_benefit_types_category FOREIGN KEY (category_id) REFERENCES benefit_categories(id),
    CONSTRAINT fk_benefit_types_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_benefit_types_frequency CHECK (frequency IN ('monthly', 'yearly')),
    CONSTRAINT chk_benefit_types_payment_month CHECK (frequency = 'monthly' OR (payment_month IS NOT NULL AND payment_day IS NOT NULL)),
    CONSTRAINT chk_benefit_types_payment_month_range CHECK (payment_month IS NULL OR (payment_month >= 1 AND payment_month <= 12)),
    CONSTRAINT chk_benefit_types_payment_day_range CHECK (payment_day IS NULL OR (payment_day >= 1 AND payment_day <= 31)),
    CONSTRAINT chk_benefit_types_value CHECK (value > 0)
);

-- Employee Benefits Table
CREATE TABLE employee_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    benefit_type_id UUID NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    assigned_by UUID,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    removed_by UUID,
    removed_at TIMESTAMP,
    removal_reason TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_employee_benefits_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_benefits_benefit_type FOREIGN KEY (benefit_type_id) REFERENCES benefit_types(id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_benefits_assigned_by FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_employee_benefits_removed_by FOREIGN KEY (removed_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT uk_employee_benefits_employee_type UNIQUE(employee_id, benefit_type_id),
    CONSTRAINT chk_employee_benefits_active CHECK (is_active = FALSE OR removed_at IS NULL)
);

-- ===========================================
-- DEDUCTIONS MANAGEMENT SYSTEM
-- ===========================================

-- Deduction Categories Table
CREATE TABLE deduction_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Deduction Types Table
CREATE TABLE deduction_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    category_id UUID NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_deduction_types_category FOREIGN KEY (category_id) REFERENCES deduction_categories(id),
    CONSTRAINT fk_deduction_types_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Employee Deductions Table
CREATE TABLE employee_deductions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL,
    deduction_type_id UUID NOT NULL,
    
    -- Loan Details
    original_amount DECIMAL(12,2) NOT NULL,
    remaining_balance DECIMAL(12,2) NOT NULL,
    monthly_deduction DECIMAL(10,2) NOT NULL,
    
    -- Status and Tracking
    is_active BOOLEAN DEFAULT TRUE,
    loan_start_date DATE NOT NULL,
    loan_end_date DATE,
    last_payment_date DATE,
    
    -- Assignment Details
    assigned_by UUID,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    removed_by UUID,
    removed_at TIMESTAMP,
    removal_reason TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_employee_deductions_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_deductions_deduction_type FOREIGN KEY (deduction_type_id) REFERENCES deduction_types(id) ON DELETE CASCADE,
    CONSTRAINT fk_employee_deductions_assigned_by FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_employee_deductions_removed_by FOREIGN KEY (removed_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT uk_employee_deductions_employee_type UNIQUE(employee_id, deduction_type_id),
    CONSTRAINT chk_employee_deductions_original_amount CHECK (original_amount > 0),
    CONSTRAINT chk_employee_deductions_remaining_balance CHECK (remaining_balance >= 0),
    CONSTRAINT chk_employee_deductions_monthly_deduction CHECK (monthly_deduction > 0),
    CONSTRAINT chk_employee_deductions_balance CHECK (remaining_balance <= original_amount),
    CONSTRAINT chk_employee_deductions_active CHECK (is_active = FALSE OR removed_at IS NULL)
);

-- Deduction Payments Table
CREATE TABLE deduction_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_deduction_id UUID NOT NULL,
    payroll_period_id UUID,
    
    -- Payment Details
    payment_amount DECIMAL(10,2) NOT NULL,
    payment_date DATE NOT NULL,
    remaining_balance_after DECIMAL(12,2) NOT NULL,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_deduction_payments_employee_deduction FOREIGN KEY (employee_deduction_id) REFERENCES employee_deductions(id) ON DELETE CASCADE,
    CONSTRAINT fk_deduction_payments_payroll_period FOREIGN KEY (payroll_period_id) REFERENCES payroll_periods(id) ON DELETE SET NULL,
    CONSTRAINT chk_deduction_payments_amount CHECK (payment_amount > 0),
    CONSTRAINT chk_deduction_payments_balance CHECK (remaining_balance_after >= 0)
);

-- ===========================================
-- PAYROLL MANAGEMENT SYSTEM
-- ===========================================

-- Payroll Periods Table
CREATE TABLE payroll_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_name VARCHAR(50) NOT NULL, -- e.g., "September 2025"
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_working_days INTEGER NOT NULL,
    total_working_hours DECIMAL(5,2) NOT NULL, -- total_working_days * 8
    status VARCHAR(20) DEFAULT 'draft', -- draft, processing, department_review, hr_review, approved, distributed, completed
    generated_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_by UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_payroll_periods_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_payroll_periods_status CHECK (status IN ('draft', 'processing', 'department_review', 'hr_review', 'approved', 'distributed', 'completed')),
    CONSTRAINT chk_payroll_periods_working_days CHECK (total_working_days > 0),
    CONSTRAINT chk_payroll_periods_working_hours CHECK (total_working_hours > 0),
    CONSTRAINT chk_payroll_periods_dates CHECK (end_date >= start_date)
);

-- Payroll Records Table
CREATE TABLE payroll_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_period_id UUID NOT NULL,
    employee_id UUID NOT NULL,
    
    -- Basic Information
    employee_name VARCHAR(255) NOT NULL,
    employee_id_number VARCHAR(50) NOT NULL,
    department_name VARCHAR(255) NOT NULL,
    
    -- Salary Information
    monthly_salary DECIMAL(12,2) NOT NULL,
    total_worked_hours DECIMAL(5,2) DEFAULT 0, -- includes actual worked hours + leave hours
    total_overtime_hours DECIMAL(5,2) DEFAULT 0, -- overtime hours from overtime requests
    total_hours DECIMAL(5,2) NOT NULL, -- same as total_worked_hours (for clarity)
    
    -- Payroll Calculations
    gross_pay DECIMAL(12,2) NOT NULL,
    total_benefits DECIMAL(10,2) DEFAULT 0,
    total_deductions DECIMAL(10,2) DEFAULT 0,
    net_pay DECIMAL(12,2) NOT NULL,
    
    -- Status and Approval
    status VARCHAR(20) DEFAULT 'pending', -- pending, approved_by_department, approved_by_hr, distributed
    department_head_id UUID,
    department_head_approved_at TIMESTAMP,
    hr_approved_at TIMESTAMP,
    distributed_at TIMESTAMP,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_payroll_records_period FOREIGN KEY (payroll_period_id) REFERENCES payroll_periods(id) ON DELETE CASCADE,
    CONSTRAINT fk_payroll_records_employee FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_payroll_records_department_head FOREIGN KEY (department_head_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_payroll_records_salary CHECK (monthly_salary > 0),
    CONSTRAINT chk_payroll_records_hours CHECK (total_hours >= 0),
    CONSTRAINT chk_payroll_records_gross_pay CHECK (gross_pay >= 0),
    CONSTRAINT chk_payroll_records_net_pay CHECK (net_pay >= 0),
    CONSTRAINT chk_payroll_records_status CHECK (status IN ('pending', 'approved_by_department', 'approved_by_hr', 'distributed'))
);

-- Payroll Benefits Table
CREATE TABLE payroll_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_record_id UUID NOT NULL,
    benefit_type_id UUID NOT NULL,
    
    -- Benefit Details
    benefit_name VARCHAR(100) NOT NULL,
    benefit_category VARCHAR(50) NOT NULL,
    benefit_amount DECIMAL(10,2) NOT NULL,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_payroll_benefits_record FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
    CONSTRAINT fk_payroll_benefits_type FOREIGN KEY (benefit_type_id) REFERENCES benefit_types(id) ON DELETE CASCADE,
    CONSTRAINT chk_payroll_benefits_amount CHECK (benefit_amount > 0)
);

-- Payroll Deductions Table
CREATE TABLE payroll_deductions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_record_id UUID NOT NULL,
    deduction_type_id UUID NOT NULL,
    
    -- Deduction Details
    deduction_name VARCHAR(100) NOT NULL,
    deduction_category VARCHAR(50) NOT NULL,
    deduction_amount DECIMAL(10,2) NOT NULL,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_payroll_deductions_record FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
    CONSTRAINT fk_payroll_deductions_type FOREIGN KEY (deduction_type_id) REFERENCES deduction_types(id) ON DELETE CASCADE,
    CONSTRAINT chk_payroll_deductions_amount CHECK (deduction_amount > 0)
);

-- Payroll History Table
CREATE TABLE payroll_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_period_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL, -- generated, department_approved, hr_approved, distributed, reprocessed
    performed_by UUID,
    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    
    -- Constraints
    CONSTRAINT fk_payroll_history_period FOREIGN KEY (payroll_period_id) REFERENCES payroll_periods(id) ON DELETE CASCADE,
    CONSTRAINT fk_payroll_history_performed_by FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_payroll_history_action CHECK (action IN ('generated', 'department_approved', 'hr_approved', 'distributed', 'reprocessed'))
);

-- ===========================================
-- AUDIT AND LOGGING TABLES
-- ===========================================

-- Audit Log Table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100) NOT NULL,
    record_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_audit_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- System Logs Table
CREATE TABLE system_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level VARCHAR(20) NOT NULL, -- info, warn, error, debug
    message TEXT NOT NULL,
    context JSONB,
    user_id UUID,
    ip_address INET,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CONSTRAINT fk_system_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_system_logs_level CHECK (level IN ('info', 'warn', 'error', 'debug'))
);

-- ===========================================
-- INDEXES FOR PERFORMANCE
-- ===========================================

-- User indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_department_id ON users(department_id);
CREATE INDEX idx_users_employee_id ON users(employee_id);
CREATE INDEX idx_users_is_active ON users(is_active);

-- Department indexes
CREATE INDEX idx_departments_name ON departments(name);
CREATE INDEX idx_departments_head_id ON departments(department_head_id);

-- Attendance indexes
CREATE INDEX idx_attendance_employee_id ON attendance_records(employee_id);
CREATE INDEX idx_attendance_date ON attendance_records(date);
CREATE INDEX idx_attendance_employee_date ON attendance_records(employee_id, date);
CREATE INDEX idx_attendance_status ON attendance_records(status);

-- Overtime indexes
CREATE INDEX idx_overtime_employee_id ON overtime_requests(employee_id);
CREATE INDEX idx_overtime_date ON overtime_requests(date);
CREATE INDEX idx_overtime_status ON overtime_requests(status);

-- Time correction indexes
CREATE INDEX idx_time_correction_employee_id ON time_correction_requests(employee_id);
CREATE INDEX idx_time_correction_date ON time_correction_requests(date);
CREATE INDEX idx_time_correction_status ON time_correction_requests(status);

-- Leave indexes
CREATE INDEX idx_leave_requests_employee_id ON leave_requests(employee_id);
CREATE INDEX idx_leave_requests_leave_type_id ON leave_requests(leave_type_id);
CREATE INDEX idx_leave_requests_status ON leave_requests(status);
CREATE INDEX idx_leave_requests_dates ON leave_requests(start_date, end_date);

-- Benefits indexes
CREATE INDEX idx_benefit_categories_name ON benefit_categories(name);
CREATE INDEX idx_benefit_types_category_id ON benefit_types(category_id);
CREATE INDEX idx_benefit_types_frequency ON benefit_types(frequency);
CREATE INDEX idx_benefit_types_active ON benefit_types(is_active);
CREATE INDEX idx_employee_benefits_employee_id ON employee_benefits(employee_id);
CREATE INDEX idx_employee_benefits_benefit_type_id ON employee_benefits(benefit_type_id);
CREATE INDEX idx_employee_benefits_active ON employee_benefits(is_active);

-- Deductions indexes
CREATE INDEX idx_deduction_categories_name ON deduction_categories(name);
CREATE INDEX idx_deduction_types_category_id ON deduction_types(category_id);
CREATE INDEX idx_deduction_types_active ON deduction_types(is_active);
CREATE INDEX idx_employee_deductions_employee_id ON employee_deductions(employee_id);
CREATE INDEX idx_employee_deductions_deduction_type_id ON employee_deductions(deduction_type_id);
CREATE INDEX idx_employee_deductions_active ON employee_deductions(is_active);
CREATE INDEX idx_deduction_payments_employee_deduction_id ON deduction_payments(employee_deduction_id);
CREATE INDEX idx_deduction_payments_payroll_period_id ON deduction_payments(payroll_period_id);

-- Payroll indexes
CREATE INDEX idx_payroll_records_period_id ON payroll_records(payroll_period_id);
CREATE INDEX idx_payroll_records_employee_id ON payroll_records(employee_id);
CREATE INDEX idx_payroll_records_status ON payroll_records(status);
CREATE INDEX idx_payroll_periods_status ON payroll_periods(status);

-- Audit indexes
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_table_name ON audit_logs(table_name);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_system_logs_level ON system_logs(level);
CREATE INDEX idx_system_logs_created_at ON system_logs(created_at);

-- ===========================================
-- TRIGGERS FOR AUTOMATIC UPDATES
-- ===========================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to all tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON departments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_attendance_records_updated_at BEFORE UPDATE ON attendance_records FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_overtime_requests_updated_at BEFORE UPDATE ON overtime_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_time_correction_requests_updated_at BEFORE UPDATE ON time_correction_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_leave_types_updated_at BEFORE UPDATE ON leave_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employee_leave_balances_updated_at BEFORE UPDATE ON employee_leave_balances FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_leave_requests_updated_at BEFORE UPDATE ON leave_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_benefit_categories_updated_at BEFORE UPDATE ON benefit_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_benefit_types_updated_at BEFORE UPDATE ON benefit_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employee_benefits_updated_at BEFORE UPDATE ON employee_benefits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_deduction_categories_updated_at BEFORE UPDATE ON deduction_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_deduction_types_updated_at BEFORE UPDATE ON deduction_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employee_deductions_updated_at BEFORE UPDATE ON employee_deductions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payroll_periods_updated_at BEFORE UPDATE ON payroll_periods FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_payroll_records_updated_at BEFORE UPDATE ON payroll_records FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===========================================
-- VIEWS FOR COMMON QUERIES
-- ===========================================

-- Employee Summary View
CREATE VIEW employee_summary AS
SELECT 
    u.id,
    u.employee_id,
    u.full_name,
    u.position,
    u.email,
    u.role,
    u.monthly_salary,
    u.is_active,
    d.name as department_name,
    d.department_head_id,
    dh.full_name as department_head_name
FROM users u
LEFT JOIN departments d ON u.department_id = d.id
LEFT JOIN users dh ON d.department_head_id = dh.id
WHERE u.role = 'employee';

-- Department Summary View
CREATE VIEW department_summary AS
SELECT 
    d.id,
    d.name,
    d.description,
    d.department_head_id,
    dh.full_name as department_head_name,
    COUNT(u.id) as employee_count
FROM departments d
LEFT JOIN users dh ON d.department_head_id = dh.id
LEFT JOIN users u ON u.department_id = d.id AND u.role = 'employee' AND u.is_active = true
GROUP BY d.id, d.name, d.description, d.department_head_id, dh.full_name;

-- Monthly Attendance Summary View
CREATE VIEW monthly_attendance_summary AS
SELECT 
    u.id as employee_id,
    u.employee_id as employee_number,
    u.full_name,
    d.name as department_name,
    DATE_TRUNC('month', ar.date) as month,
    COUNT(ar.id) as days_present,
    SUM(ar.total_hours_worked) as total_hours,
    SUM(ar.total_late_deduction_hours) as total_late_deduction,
    AVG(ar.total_hours_worked) as avg_daily_hours
FROM users u
LEFT JOIN departments d ON u.department_id = d.id
LEFT JOIN attendance_records ar ON u.id = ar.employee_id
WHERE u.role = 'employee' AND u.is_active = true
GROUP BY u.id, u.employee_id, u.full_name, d.name, DATE_TRUNC('month', ar.date);

-- ===========================================
-- INITIAL DATA SETUP
-- ===========================================

-- Insert default leave types
INSERT INTO leave_types (name, description, is_unlimited, default_days, is_gender_specific, applicable_gender) VALUES
('Vacation Leave', 'Annual vacation leave', false, 15, false, NULL),
('Sick Leave', 'Medical and health-related leave', true, 0, false, NULL),
('Emergency Leave', 'Personal emergency leave', false, 5, false, NULL),
('Maternity Leave', 'Maternity leave for female employees', false, 105, true, 'female'),
('Paternity Leave', 'Paternity leave for male employees', false, 7, true, 'male'),
('Bereavement Leave', 'Leave for family member death', false, 3, false, NULL),
('Study Leave', 'Leave for educational purposes', false, 5, false, NULL);

-- Insert default benefit categories
INSERT INTO benefit_categories (name, description) VALUES
('Allowances', 'Monthly allowances and benefits'),
('Bonuses', 'Annual and performance bonuses'),
('Insurance', 'Health and life insurance coverage'),
('Perks', 'Additional employee perks and benefits');

-- Insert default benefit types
INSERT INTO benefit_types (name, description, category_id, value, frequency, is_taxable) VALUES
('PERA', 'Personal Economic Relief Allowance', (SELECT id FROM benefit_categories WHERE name = 'Allowances'), 2000.00, 'monthly', false),
('Transportation Allowance', 'Monthly transportation allowance', (SELECT id FROM benefit_categories WHERE name = 'Allowances'), 1000.00, 'monthly', true),
('Hazard Pay', 'Hazard pay for dangerous work', (SELECT id FROM benefit_categories WHERE name = 'Allowances'), 500.00, 'monthly', true),
('Christmas Bonus', 'Annual Christmas bonus', (SELECT id FROM benefit_categories WHERE name = 'Bonuses'), 5000.00, 'yearly', true),
('Performance Bonus', 'Performance-based bonus', (SELECT id FROM benefit_categories WHERE name = 'Bonuses'), 3000.00, 'yearly', true),
('Health Insurance', 'Health insurance coverage', (SELECT id FROM benefit_categories WHERE name = 'Insurance'), 1500.00, 'monthly', true),
('Life Insurance', 'Life insurance coverage', (SELECT id FROM benefit_categories WHERE name = 'Insurance'), 500.00, 'monthly', true);

-- Insert default deduction categories
INSERT INTO deduction_categories (name, description) VALUES
('GIS Loans', 'Government Insurance System loans'),
('HDMF Loans', 'Home Development Mutual Fund loans'),
('Bank Loans', 'Individual bank loans'),
('Government', 'Government contributions and taxes');

-- Insert default deduction types
INSERT INTO deduction_types (name, description, category_id) VALUES
('CONSOL', 'Consolidated loan deductions', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('EML', 'Emergency loan deductions', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('EAL', 'Educational assistance loan deductions', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('Policy', 'Policy loan deductions', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('Opt Life', 'Optional life insurance loan deductions', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('HELP', 'Health emergency loan program deductions', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('GFAL', 'Government financial assistance loan deductions', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('MPL', 'Multi-purpose loan deductions', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('CPL', 'Calamity loan deductions', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('HDMF MPL', 'HDMF Multi-purpose loan deductions', (SELECT id FROM deduction_categories WHERE name = 'HDMF Loans')),
('HDMF CAL', 'HDMF Calamity loan deductions', (SELECT id FROM deduction_categories WHERE name = 'HDMF Loans')),
('HDMF MP2', 'HDMF Modified Pag-IBIG 2 loan deductions', (SELECT id FROM deduction_categories WHERE name = 'HDMF Loans')),
('LBP', 'Land Bank of the Philippines loan deductions', (SELECT id FROM deduction_categories WHERE name = 'Bank Loans')),
('DBP', 'Development Bank of the Philippines loan deductions', (SELECT id FROM deduction_categories WHERE name = 'Bank Loans')),
('CSB', 'City Savings Bank loan deductions', (SELECT id FROM deduction_categories WHERE name = 'Bank Loans')),
('LMPC', 'Local Multipurpose Cooperative loan deductions', (SELECT id FROM deduction_categories WHERE name = 'Bank Loans')),
('UCPB', 'United Coconut Planters Bank loan deductions', (SELECT id FROM deduction_categories WHERE name = 'Bank Loans'));

-- ===========================================
-- COMMENTS AND DOCUMENTATION
-- ===========================================

-- Add table comments
COMMENT ON TABLE users IS 'Core user table for HR, Department Heads, and Employees';
COMMENT ON TABLE departments IS 'Organizational departments with department head assignments';
COMMENT ON TABLE attendance_records IS 'Daily attendance records with morning/afternoon sessions';
COMMENT ON TABLE overtime_requests IS 'Overtime work requests with approval workflow';
COMMENT ON TABLE time_correction_requests IS 'Time correction requests for missed clock in/out';
COMMENT ON TABLE leave_requests IS 'Employee leave requests with approval workflow';
COMMENT ON TABLE payroll_records IS 'Monthly payroll records for each employee';
COMMENT ON TABLE audit_logs IS 'Audit trail for all system changes';

-- Add column comments for key fields
COMMENT ON COLUMN users.employee_id IS 'Unique employee ID in format EMP-YEAR-0000001';
COMMENT ON COLUMN users.role IS 'User role: hr, department_head, or employee';
COMMENT ON COLUMN attendance_records.total_hours_worked IS 'Total hours worked including leave hours';
COMMENT ON COLUMN payroll_records.gross_pay IS 'Calculated as (total_worked_hours / monthly_working_hours) * monthly_salary';
COMMENT ON COLUMN payroll_records.net_pay IS 'Final pay after benefits and deductions';

-- ===========================================
-- SCHEMA COMPLETION
-- ===========================================

-- Grant necessary permissions (adjust as needed for your setup)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO hr_admin;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO hr_admin;

-- Schema version tracking
CREATE TABLE schema_versions (
    id SERIAL PRIMARY KEY,
    version VARCHAR(20) NOT NULL,
    description TEXT,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO schema_versions (version, description) VALUES 
('1.0.0', 'Initial HR Management System schema with all core tables and relationships');
