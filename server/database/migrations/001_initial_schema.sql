-- ===========================================
-- Migration: Initial Schema Bootstrap (Canonical Baseline 1.3.2)
-- Description: Boots a fresh database to the full canonical schema.
-- Notes:
--  - Adds pgcrypto extension to support gen_random_uuid() used by baseline
--  - Includes the authoritative baseline schema from server/database/schemas/01_initial_schema_documentation_aligned.sql
--  - Marks later filesystem migrations (002-012) as applied to avoid reapplying
-- ===========================================

-- Ensure pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ================= BEGIN: Canonical Baseline =================
-- Copied from server/database/schemas/01_initial_schema_documentation_aligned.sql
-- Minor additions: none (kept intact for alignment). The baseline itself
-- creates uuid-ossp and uses gen_random_uuid(), which is provided by pgcrypto.

-- ===========================================
-- HR Management System - Database Schema (DOCUMENTATION ALIGNED)
-- ===========================================
-- Created: 2025-01-15
-- Version: 1.3.2
-- Description: Complete database schema aligned with documentation
-- Updated: 2025-10-27 - Added notifications table, captured attendance images, expanded time correction window
-- Updated: 2025-10-26 - Added leave request cancellation support and payroll workflow improvements
-- Updated: 2025-01-15 - Added department head notes for HR review requests and multi-department payroll review support
-- 
-- This schema creates all tables, indexes, constraints, and initial data
-- for the HR Management System based on the comprehensive documentation.
-- ===========================================

-- Enable UUID extension for generating unique identifiers
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- 1. CREATE CORE TABLES (NO DEPENDENCIES)
-- ===========================================

-- Departments table (independent)
CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Leave types table (independent)
CREATE TABLE IF NOT EXISTS leave_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_unlimited BOOLEAN DEFAULT FALSE,
    default_days INTEGER DEFAULT 0,
    is_gender_specific BOOLEAN DEFAULT FALSE,
    applicable_gender VARCHAR(10),
    created_by UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (is_unlimited = TRUE OR default_days > 0),
    CHECK (applicable_gender IN ('male', 'female') OR applicable_gender IS NULL)
);

-- Benefit categories table (independent)
CREATE TABLE IF NOT EXISTS benefit_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Deduction categories table (independent)
CREATE TABLE IF NOT EXISTS deduction_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===========================================
-- 2. CREATE USER-RELATED TABLES
-- ===========================================

-- Users table (depends on departments) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    position VARCHAR(255), -- Employee position (e.g., "Software Engineer", "Manager")
    gender VARCHAR(10), -- Employee gender for gender-specific leave types
    role VARCHAR(20) NOT NULL, -- 'hr', 'department_head', 'employee'
    department_id UUID REFERENCES departments(id),
    employee_id VARCHAR(50) UNIQUE, -- Only for employees (format: EMP-YEAR-0000001)
    monthly_salary DECIMAL(12,2), -- Only for employees
    is_active BOOLEAN DEFAULT TRUE,
    email_verified BOOLEAN DEFAULT FALSE,
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP,
    setup_token TEXT, -- For initial account setup
    setup_token_expires TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (role IN ('hr', 'department_head', 'employee')),
    CHECK (gender IN ('male', 'female') OR gender IS NULL),
    CHECK (role = 'employee' OR employee_id IS NULL),
    CHECK (role = 'employee' OR monthly_salary IS NULL)
);

-- ID cards table (depends on users) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS id_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    qr_code_data VARCHAR(255) NOT NULL, -- Employee ID encoded in QR
    qr_code_image_path VARCHAR(500), -- Path to QR code image
    id_card_image_path VARCHAR(500), -- Path to generated ID card
    generated_by UUID REFERENCES users(id),
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Constraints
    UNIQUE(employee_id)
);

-- ===========================================
-- 3. CREATE ATTENDANCE TABLES (DOCUMENTATION ALIGNED)
-- ===========================================

-- Attendance records table (depends on users) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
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
    
    -- Status and Leave Integration
    status VARCHAR(20) DEFAULT 'present' CHECK (status IN ('present', 'absent', 'late', 'half_day', 'on_leave')),
    leave_request_id UUID,
    leave_type_name VARCHAR(100),
    notes TEXT,
    
    -- Captured Images per Session (for kiosk system)
    morning_login_captured_image TEXT,
    morning_logout_captured_image TEXT,
    afternoon_login_captured_image TEXT,
    afternoon_logout_captured_image TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, date),
    CHECK (morning_hours_worked >= 0 AND morning_hours_worked <= 4),
    CHECK (afternoon_hours_worked >= 0 AND afternoon_hours_worked <= 4),
    CHECK (total_hours_worked >= 0 AND total_hours_worked <= 8)
);

-- Overtime requests table (depends on users) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS overtime_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    date DATE NOT NULL,
    
    -- Overtime Details
    requested_hours DECIMAL(4,2) NOT NULL,
    approved_hours DECIMAL(4,2) DEFAULT 0,
    start_time TIME,
    end_time TIME,
    
    -- Request Details
    reason TEXT NOT NULL,
    
    -- Approval Workflow
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
    requested_by UUID,
    approved_by UUID,
    approved_at TIMESTAMP,
    approval_notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    CHECK (requested_hours > 0 AND requested_hours <= 12),
    CHECK (approved_hours >= 0 AND approved_hours <= requested_hours)
);

-- Time correction requests text (depends on users) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS time_correction_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    attendance_record_id UUID NOT NULL,
    correction_type VARCHAR(20) NOT NULL CHECK (correction_type IN ('morning_in', 'morning_out', 'afternoon_in', 'afternoon_out')),
    requested_time TIME NOT NULL,
    reason TEXT NOT NULL,
    
    -- Approval Details
    approved_time TIME,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
    approved_by UUID,
    approved_at TIMESTAMP,
    approval_comments TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (attendance_record_id) REFERENCES attendance_records(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
    CHECK (requested_time >= '06:00:00' AND requested_time <= '20:00:00'),
    UNIQUE(user_id, attendance_record_id, correction_type)
);

-- ===========================================
-- 4. CREATE LEAVE MANAGEMENT TABLES (DOCUMENTATION ALIGNED)
-- ===========================================

-- Employee leave balances table (depends on users and leave_types) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS employee_leave_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    leave_type_id UUID NOT NULL,
    remaining_days INTEGER DEFAULT 0,
    is_unlimited BOOLEAN DEFAULT FALSE,
    year INTEGER NOT NULL,
    
    -- Soft Delete Fields
    is_active BOOLEAN DEFAULT TRUE,
    deleted_by UUID,
    deleted_at TIMESTAMP,
    deletion_reason TEXT,
    reactivated_by UUID,
    reactivated_at TIMESTAMP,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
    FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (reactivated_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE(user_id, leave_type_id, year),
    CHECK (is_unlimited = TRUE OR remaining_days >= 0),
    CHECK (is_active = FALSE OR (deleted_at IS NULL AND deleted_by IS NULL))
);

-- Leave requests table (depends on users, leave_types) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    leave_type_id UUID NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days INTEGER NOT NULL,
    reason TEXT NOT NULL,
    
    -- Two-Step Approval Workflow
    status VARCHAR(30) DEFAULT 'pending_department_head' CHECK (status IN ('pending_department_head', 'approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr', 'cancelled')),
    
    -- Department Head Approval
    department_head_approved_by UUID,
    department_head_approved_at TIMESTAMP,
    department_head_comments TEXT,
    
    -- HR Approval
    hr_approved_by UUID,
    hr_approved_at TIMESTAMP,
    hr_comments TEXT,
    
    -- Cancellation Fields (for employee self-service)
    cancelled_by UUID,
    cancelled_at TIMESTAMP,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
    FOREIGN KEY (department_head_approved_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (hr_approved_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL,
    CHECK (start_date <= end_date),
    CHECK (total_days > 0),
    CHECK (end_date >= CURRENT_DATE - INTERVAL '7 days')
);

-- ===========================================
-- 5. CREATE BENEFITS TABLES (DOCUMENTATION ALIGNED)
-- ===========================================

-- Benefit types table (depends on benefit_categories) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS benefit_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    category_id UUID NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('monthly', 'yearly')),
    payment_month INTEGER,
    payment_day INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    is_taxable BOOLEAN DEFAULT FALSE,
    created_by UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    FOREIGN KEY (category_id) REFERENCES benefit_categories(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CHECK (frequency = 'monthly' OR (payment_month IS NOT NULL AND payment_day IS NOT NULL)),
    CHECK (payment_month IS NULL OR (payment_month >= 1 AND payment_month <= 12)),
    CHECK (payment_day IS NULL OR (payment_day >= 1 AND payment_day <= 31)),
    CHECK (value > 0)
);

-- Employee benefits table (depends on users and benefit_types) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS employee_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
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
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (benefit_type_id) REFERENCES benefit_types(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (removed_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE(user_id, benefit_type_id),
    CHECK (is_active = FALSE OR removed_at IS NULL)
);

-- ===========================================
-- 6. CREATE DEDUCTIONS TABLES (DOCUMENTATION ALIGNED)
-- ===========================================

-- Deduction types table (depends on deduction_categories) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS deduction_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    category_id UUID NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    FOREIGN KEY (category_id) REFERENCES deduction_categories(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Employee deductions table (depends on users and deduction_types) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS employee_deductions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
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
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (deduction_type_id) REFERENCES deduction_types(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (removed_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE(user_id, deduction_type_id),
    CHECK (original_amount > 0),
    CHECK (remaining_balance >= 0),
    CHECK (monthly_deduction > 0),
    CHECK (remaining_balance <= original_amount),
    CHECK (is_active = FALSE OR removed_at IS NULL)
);

-- Deduction payments table (depends on employee_deductions) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS deduction_payments (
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
    FOREIGN KEY (employee_deduction_id) REFERENCES employee_deductions(id) ON DELETE CASCADE,
    CHECK (payment_amount > 0),
    CHECK (remaining_balance_after >= 0)
);

-- ===========================================
-- 7. CREATE PAYROLL TABLES (DOCUMENTATION ALIGNED)
-- ===========================================

-- Payroll periods table (independent) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS payroll_periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_name VARCHAR(50) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_working_days INTEGER NOT NULL,
    total_working_hours DECIMAL(5,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'processing', 'department_review', 'hr_review', 'approved', 'distributed', 'completed')),
    generated_at TIMESTAMP,
    completed_at TIMESTAMP,
    notes TEXT,
    created_by UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CHECK (total_working_days > 0),
    CHECK (total_working_hours > 0),
    CHECK (end_date >= start_date)
);

-- Payroll records table (depends on users and payroll_periods) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS payroll_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_period_id UUID NOT NULL,
    user_id UUID NOT NULL,
    
    -- Basic Information
    employee_name VARCHAR(255) NOT NULL,
    employee_id_number VARCHAR(50) NOT NULL,
    department_name VARCHAR(255) NOT NULL,
    
    -- Salary Information
    monthly_salary DECIMAL(12,2) NOT NULL,
    total_worked_hours DECIMAL(5,2) DEFAULT 0,
    total_overtime_hours DECIMAL(5,2) DEFAULT 0,
    total_hours DECIMAL(5,2) NOT NULL,
    
    -- Payroll Calculations
    gross_pay DECIMAL(12,2) NOT NULL,
    total_benefits DECIMAL(10,2) DEFAULT 0,
    total_deductions DECIMAL(10,2) DEFAULT 0,
    net_pay DECIMAL(12,2) NOT NULL,
    
    -- Status and Approval
    status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'approved_by_department', 'approved_by_hr', 'hr_review_requested', 'distributed')),
    department_head_id UUID,
    department_head_approved_at TIMESTAMP,
    hr_approved_at TIMESTAMP,
    distributed_at TIMESTAMP,
    department_head_notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    FOREIGN KEY (payroll_period_id) REFERENCES payroll_periods(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (department_head_id) REFERENCES users(id) ON DELETE SET NULL,
    CHECK (monthly_salary > 0),
    CHECK (total_hours >= 0),
    CHECK (gross_pay >= 0),
    CHECK (net_pay >= 0)
);

-- Payroll benefits table (depends on payroll_records and benefit_types) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS payroll_benefits (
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
    FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
    FOREIGN KEY (benefit_type_id) REFERENCES benefit_types(id) ON DELETE CASCADE,
    CHECK (benefit_amount > 0)
);

-- Payroll deductions table (depends on payroll_records and deduction_types) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS payroll_deductions (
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
    FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
    FOREIGN KEY (deduction_type_id) REFERENCES deduction_types(id) ON DELETE CASCADE,
    CHECK (deduction_amount > 0)
);

-- Payroll history table (depends on payroll_records) - ALIGNED WITH DOCUMENTATION
CREATE TABLE IF NOT EXISTS payroll_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_period_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL CHECK (action IN ('generated', 'department_approved', 'hr_approved', 'distributed', 'reprocessed')),
    performed_by UUID,
    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    
    -- Constraints
    FOREIGN KEY (payroll_period_id) REFERENCES payroll_periods(id) ON DELETE CASCADE,
    FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ===========================================
-- 8. CREATE AUDIT AND LOGGING TABLES
-- ===========================================

-- Audit logs table (depends on users)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100),
    record_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- System logs table (independent)
CREATE TABLE IF NOT EXISTS system_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level VARCHAR(20) NOT NULL CHECK (level IN ('error', 'warn', 'info', 'debug')),
    message TEXT NOT NULL,
    context JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications table (depends on users)
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Notification Details
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'leave_request', 'overtime_request', 'time_correction', 'payroll', 'system', 'info', 'success', 'warning', 'error'
    
    -- Related Entity (optional)
    related_entity_type VARCHAR(50), -- 'leave_request', 'overtime_request', 'time_correction_request', 'payroll_record', 'employee', 'department'
    related_entity_id UUID,
    
    -- Status
    is_read BOOLEAN DEFAULT FALSE,
    is_important BOOLEAN DEFAULT FALSE,
    
    -- Action (optional)
    action_url VARCHAR(500),
    action_text VARCHAR(100),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP,
    
    -- Constraints
    CHECK (type IN ('leave_request', 'overtime_request', 'time_correction', 'payroll', 'system', 'info', 'success', 'warning', 'error')),
    CHECK (related_entity_type IN ('leave_request', 'overtime_request', 'time_correction_request', 'payroll_record', 'employee', 'department') OR related_entity_type IS NULL)
);

-- ===========================================
-- 9. CREATE INDEXES FOR PERFORMANCE
-- ===========================================

-- User indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_employee_id ON users(employee_id);
CREATE INDEX IF NOT EXISTS idx_users_department_id ON users(department_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

-- Attendance indexes
CREATE INDEX IF NOT EXISTS idx_attendance_records_user_id ON attendance_records(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_date ON attendance_records(date);
CREATE INDEX IF NOT EXISTS idx_attendance_records_user_date ON attendance_records(user_id, date);

-- Leave indexes
CREATE INDEX IF NOT EXISTS idx_leave_requests_user_id ON leave_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_start_date ON leave_requests(start_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_cancelled_status ON leave_requests(status) WHERE status = 'cancelled';

-- Payroll indexes
CREATE INDEX IF NOT EXISTS idx_payroll_records_user_id ON payroll_records(user_id);
CREATE INDEX IF NOT EXISTS idx_payroll_records_period_id ON payroll_records(payroll_period_id);
CREATE INDEX IF NOT EXISTS idx_payroll_records_status ON payroll_records(status);

-- Audit indexes
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

-- System logs indexes
CREATE INDEX IF NOT EXISTS idx_system_logs_level ON system_logs(level);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at);

-- Notifications indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- ===========================================
-- 10. CREATE TRIGGERS FOR UPDATED_AT
-- ===========================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to all tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON departments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_leave_types_updated_at BEFORE UPDATE ON leave_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_benefit_categories_updated_at BEFORE UPDATE ON benefit_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_deduction_categories_updated_at BEFORE UPDATE ON deduction_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_benefit_types_updated_at BEFORE UPDATE ON benefit_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_deduction_types_updated_at BEFORE UPDATE ON deduction_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===========================================
-- 11. CREATE VIEWS FOR COMMON QUERIES
-- ===========================================

-- Employee summary view - ALIGNED WITH DOCUMENTATION
CREATE OR REPLACE VIEW employee_summary AS
SELECT 
    u.id,
    u.employee_id,
    u.email,
    u.full_name,
    u.position,
    u.role,
    u.is_active,
    d.name as department_name
FROM users u
LEFT JOIN departments d ON u.department_id = d.id
WHERE u.role IN ('department_head', 'employee');

-- Attendance summary view - ALIGNED WITH DOCUMENTATION
CREATE OR REPLACE VIEW attendance_summary AS
SELECT 
    u.id as user_id,
    u.employee_id,
    u.full_name as employee_name,
    ar.date,
    ar.morning_login_time,
    ar.morning_logout_time,
    ar.afternoon_login_time,
    ar.afternoon_logout_time,
    ar.total_hours_worked,
    ar.status
FROM users u
JOIN attendance_records ar ON u.id = ar.user_id
ORDER BY ar.date DESC;

-- Leave balance summary view - ALIGNED WITH DOCUMENTATION
CREATE OR REPLACE VIEW leave_balance_summary AS
SELECT 
    u.id as user_id,
    u.employee_id,
    u.full_name as employee_name,
    lt.name as leave_type,
    elb.year,
    elb.remaining_days,
    elb.is_unlimited
FROM users u
JOIN employee_leave_balances elb ON u.id = elb.user_id
JOIN leave_types lt ON elb.leave_type_id = lt.id
ORDER BY u.employee_id, lt.name;

-- ===========================================
-- 12. INSERT INITIAL DATA
-- ===========================================

-- Insert default departments
INSERT INTO departments (name, description) VALUES
('Human Resources', 'Human Resources Department'),
('Information Technology', 'Information Technology Department'),
('Finance', 'Finance and Accounting Department'),
('Operations', 'Operations Department'),
('Marketing', 'Marketing and Sales Department')
ON CONFLICT (name) DO NOTHING;

-- Insert default leave types
INSERT INTO leave_types (name, description, is_unlimited, default_days, is_gender_specific, applicable_gender) VALUES
('Sick Leave', 'Medical leave for illness or health issues', true, 0, false, NULL),
('Vacation Leave', 'Annual vacation leave', false, 15, false, NULL),
('Personal Leave', 'Personal time off', false, 5, false, NULL),
('Emergency Leave', 'Emergency situations', true, 0, false, NULL),
('Maternity Leave', 'Maternity leave for female employees', false, 90, true, 'female'),
('Paternity Leave', 'Paternity leave for male employees', false, 7, true, 'male')
ON CONFLICT (name) DO NOTHING;

-- Insert default benefit categories
INSERT INTO benefit_categories (name, description) VALUES
('Allowances', 'Monthly allowances and benefits'),
('Bonuses', 'Annual bonuses and incentives'),
('Insurance', 'Health and life insurance benefits'),
('Perks', 'Additional perks and benefits')
ON CONFLICT (name) DO NOTHING;

-- Insert default benefit types
INSERT INTO benefit_types (name, description, category_id, value, frequency, payment_month, payment_day, is_taxable) VALUES
('PERA', 'Personal Economic Relief Allowance', (SELECT id FROM benefit_categories WHERE name = 'Allowances'), 2000.00, 'monthly', NULL, NULL, false),
('Transportation Allowance', 'Monthly transportation allowance', (SELECT id FROM benefit_categories WHERE name = 'Allowances'), 1500.00, 'monthly', NULL, NULL, true),
('Hazard Pay', 'Monthly hazard pay allowance', (SELECT id FROM benefit_categories WHERE name = 'Allowances'), 3000.00, 'monthly', NULL, NULL, true),
('Christmas Bonus', 'Annual Christmas bonus', (SELECT id FROM benefit_categories WHERE name = 'Bonuses'), 5000.00, 'yearly', 12, 25, false)
ON CONFLICT DO NOTHING;

-- Insert default deduction categories
INSERT INTO deduction_categories (name, description) VALUES
('GIS Loans', 'Government Insurance System loans'),
('HDMF Loans', 'Home Development Mutual Fund loans'),
('Bank Loans', 'Individual bank loans'),
('Tax Deductions', 'Government tax deductions')
ON CONFLICT (name) DO NOTHING;

-- Insert default deduction types
INSERT INTO deduction_types (name, description, category_id) VALUES
('CONSOL', 'Consolidated loan', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('EML', 'Emergency loan', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
('MPL', 'Multi-purpose loan', (SELECT id FROM deduction_categories WHERE name = 'HDMF Loans')),
('CAL', 'Calamity loan', (SELECT id FROM deduction_categories WHERE name = 'HDMF Loans')),
('Income Tax', 'Government income tax', (SELECT id FROM deduction_categories WHERE name = 'Tax Deductions')),
('SSS Contribution', 'Social Security System contribution', (SELECT id FROM deduction_categories WHERE name = 'Tax Deductions'))
ON CONFLICT DO NOTHING;

-- ===========================================
-- 13. UPDATE SCHEMA VERSION
-- ===========================================

-- Create schema_versions table first
CREATE TABLE IF NOT EXISTS schema_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert HR admin user (for initial setup)
INSERT INTO users (email, password_hash, full_name, role, department_id, is_active, email_verified) VALUES
('hr@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBdX4vN9cF4J8i', 'HR Administrator', 'hr', (SELECT id FROM departments WHERE name = 'Human Resources'), true, true)
ON CONFLICT (email) DO NOTHING;

-- Insert schema version record for canonical schema
INSERT INTO schema_versions (version, description) VALUES ('1.3.2', 'Documentation-aligned database schema with all tables, indexes, initial data, leave request cancellation support, payroll workflow improvements, department head notes for HR review requests, and multi-department payroll review support (VARCHAR(30) for payroll_records.status with hr_review_requested status)')
ON CONFLICT (version) DO UPDATE SET 
    description = EXCLUDED.description,
    applied_at = CURRENT_TIMESTAMP;

-- ================= END: Canonical Baseline =================

-- Mark filesystem migrations (002-012) as already applied when bootstrapping
-- so subsequent runs of the migration runner will skip them.
INSERT INTO schema_versions (version, description) VALUES
('1.2.0', 'Skip: Soft delete fields already present (baseline)'),
('1.3.0', 'Skip: Leave request cancelled status already present (baseline)'),
('1.4.0', 'Skip: payroll_records.status length already adjusted (baseline)'),
('1.5.0', 'Skip: Department head notes field already present (baseline)'),
('1.6.0', 'Skip: Payroll period notes already present (baseline)'),
('1.7.0', 'Skip: Time correction constraint already updated (baseline)'),
('1.8.0', 'Skip: Attendance captured_image already present (baseline)'),
('1.9.0', 'Skip: Multiple captured images already present (baseline)'),
('1.10.0', 'Skip: Notifications table already present (baseline)'),
('1.11.0', 'Skip: Notifications updates for overtime already present (baseline)'),
('1.12.0', 'Skip: Kiosks table already present (baseline)')
ON CONFLICT (version) DO NOTHING;

-- Summary
SELECT 'Initial schema bootstrap (baseline 1.3.2) applied' AS status;


