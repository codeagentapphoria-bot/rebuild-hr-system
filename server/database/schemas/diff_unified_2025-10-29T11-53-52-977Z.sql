--- "/home/kim/CG3 Tech/Projects/Personal Project 2025/application/server/database/schemas/01_initial_schema_documentation_aligned.sql"	2025-10-28 16:10:09.265423176 -0500
+++ "/home/kim/CG3 Tech/Projects/Personal Project 2025/application/server/database/schemas/prod_schema_2025-10-29T11-53-52-977Z.sql"	2025-10-29 06:53:53.262575983 -0500
@@ -1,715 +1,157 @@
--- ===========================================
--- HR Management System - Database Schema (DOCUMENTATION ALIGNED)
--- ===========================================
--- Created: 2025-01-15
--- Version: 1.3.2
--- Description: Complete database schema aligned with documentation
--- Updated: 2025-10-27 - Added notifications table, captured attendance images, expanded time correction window
--- Updated: 2025-10-26 - Added leave request cancellation support and payroll workflow improvements
--- Updated: 2025-01-15 - Added department head notes for HR review requests and multi-department payroll review support
--- 
--- This schema creates all tables, indexes, constraints, and initial data
--- for the HR Management System based on the comprehensive documentation.
--- ===========================================
-
--- Enable UUID extension for generating unique identifiers
-CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-
--- ===========================================
--- 1. CREATE CORE TABLES (NO DEPENDENCIES)
--- ===========================================
-
--- Departments table (independent)
-CREATE TABLE IF NOT EXISTS departments (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    name VARCHAR(100) NOT NULL UNIQUE,
-    description TEXT,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-);
-
--- Leave types table (independent)
-CREATE TABLE IF NOT EXISTS leave_types (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    name VARCHAR(100) NOT NULL UNIQUE,
-    description TEXT,
-    is_unlimited BOOLEAN DEFAULT FALSE,
-    default_days INTEGER DEFAULT 0,
-    is_gender_specific BOOLEAN DEFAULT FALSE,
-    applicable_gender VARCHAR(10),
-    created_by UUID,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    CHECK (is_unlimited = TRUE OR default_days > 0),
-    CHECK (applicable_gender IN ('male', 'female') OR applicable_gender IS NULL)
-);
-
--- Benefit categories table (independent)
-CREATE TABLE IF NOT EXISTS benefit_categories (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    name VARCHAR(100) NOT NULL UNIQUE,
-    description TEXT,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-);
-
--- Deduction categories table (independent)
-CREATE TABLE IF NOT EXISTS deduction_categories (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    name VARCHAR(100) NOT NULL UNIQUE,
-    description TEXT,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-);
-
--- ===========================================
--- 2. CREATE USER-RELATED TABLES
--- ===========================================
-
--- Users table (depends on departments) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS users (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    email VARCHAR(255) NOT NULL UNIQUE,
-    password_hash VARCHAR(255) NOT NULL,
-    full_name VARCHAR(255) NOT NULL,
-    position VARCHAR(255), -- Employee position (e.g., "Software Engineer", "Manager")
-    gender VARCHAR(10), -- Employee gender for gender-specific leave types
-    role VARCHAR(20) NOT NULL, -- 'hr', 'department_head', 'employee'
-    department_id UUID REFERENCES departments(id),
-    employee_id VARCHAR(50) UNIQUE, -- Only for employees (format: EMP-YEAR-0000001)
-    monthly_salary DECIMAL(12,2), -- Only for employees
-    is_active BOOLEAN DEFAULT TRUE,
-    email_verified BOOLEAN DEFAULT FALSE,
-    password_reset_token VARCHAR(255),
-    password_reset_expires TIMESTAMP,
-    setup_token TEXT, -- For initial account setup
-    setup_token_expires TIMESTAMP,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    CHECK (role IN ('hr', 'department_head', 'employee')),
-    CHECK (gender IN ('male', 'female') OR gender IS NULL),
-    CHECK (role = 'employee' OR employee_id IS NULL),
-    CHECK (role = 'employee' OR monthly_salary IS NULL)
-);
-
--- ID cards table (depends on users) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS id_cards (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
-    qr_code_data VARCHAR(255) NOT NULL, -- Employee ID encoded in QR
-    qr_code_image_path VARCHAR(500), -- Path to QR code image
-    id_card_image_path VARCHAR(500), -- Path to generated ID card
-    generated_by UUID REFERENCES users(id),
-    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    is_active BOOLEAN DEFAULT TRUE,
-    
-    -- Constraints
-    UNIQUE(employee_id)
-);
-
--- ===========================================
--- 3. CREATE ATTENDANCE TABLES (DOCUMENTATION ALIGNED)
--- ===========================================
-
--- Attendance records table (depends on users) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS attendance_records (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    user_id UUID NOT NULL,
-    date DATE NOT NULL,
-    
-    -- Morning Session
-    morning_login_time TIME,
-    morning_logout_time TIME,
-    morning_hours_worked DECIMAL(4,2) DEFAULT 0,
-    morning_late_deduction_hours DECIMAL(4,2) DEFAULT 0,
-    
-    -- Afternoon Session  
-    afternoon_login_time TIME,
-    afternoon_logout_time TIME,
-    afternoon_hours_worked DECIMAL(4,2) DEFAULT 0,
-    afternoon_late_deduction_hours DECIMAL(4,2) DEFAULT 0,
-    
-    -- Daily Totals
-    total_hours_worked DECIMAL(4,2) DEFAULT 0,
-    total_late_deduction_hours DECIMAL(4,2) DEFAULT 0,
-    
-    -- Status and Leave Integration
-    status VARCHAR(20) DEFAULT 'present' CHECK (status IN ('present', 'absent', 'late', 'half_day', 'on_leave')),
-    leave_request_id UUID,
-    leave_type_name VARCHAR(100),
-    notes TEXT,
-    
-    -- Captured Images per Session (for kiosk system)
-    morning_login_captured_image TEXT,
-    morning_logout_captured_image TEXT,
-    afternoon_login_captured_image TEXT,
-    afternoon_logout_captured_image TEXT,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
-    UNIQUE(user_id, date),
-    CHECK (morning_hours_worked >= 0 AND morning_hours_worked <= 4),
-    CHECK (afternoon_hours_worked >= 0 AND afternoon_hours_worked <= 4),
-    CHECK (total_hours_worked >= 0 AND total_hours_worked <= 8)
-);
-
--- Overtime requests table (depends on users) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS overtime_requests (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    user_id UUID NOT NULL,
-    date DATE NOT NULL,
-    
-    -- Overtime Details
-    requested_hours DECIMAL(4,2) NOT NULL,
-    approved_hours DECIMAL(4,2) DEFAULT 0,
-    start_time TIME,
-    end_time TIME,
-    
-    -- Request Details
-    reason TEXT NOT NULL,
-    
-    -- Approval Workflow
-    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
-    requested_by UUID,
-    approved_by UUID,
-    approved_at TIMESTAMP,
-    approval_notes TEXT,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
-    FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE SET NULL,
-    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
-    CHECK (requested_hours > 0 AND requested_hours <= 12),
-    CHECK (approved_hours >= 0 AND approved_hours <= requested_hours)
-);
-
--- Time correction requests text (depends on users) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS time_correction_requests (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    user_id UUID NOT NULL,
-    attendance_record_id UUID NOT NULL,
-    correction_type VARCHAR(20) NOT NULL CHECK (correction_type IN ('morning_in', 'morning_out', 'afternoon_in', 'afternoon_out')),
-    requested_time TIME NOT NULL,
-    reason TEXT NOT NULL,
-    
-    -- Approval Details
-    approved_time TIME,
-    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'denied')),
-    approved_by UUID,
-    approved_at TIMESTAMP,
-    approval_comments TEXT,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
-    FOREIGN KEY (attendance_record_id) REFERENCES attendance_records(id) ON DELETE CASCADE,
-    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL,
-    CHECK (requested_time >= '06:00:00' AND requested_time <= '20:00:00'),
-    UNIQUE(user_id, attendance_record_id, correction_type)
-);
-
--- ===========================================
--- 4. CREATE LEAVE MANAGEMENT TABLES (DOCUMENTATION ALIGNED)
--- ===========================================
-
--- Employee leave balances table (depends on users and leave_types) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS employee_leave_balances (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    user_id UUID NOT NULL,
-    leave_type_id UUID NOT NULL,
-    remaining_days INTEGER DEFAULT 0,
-    is_unlimited BOOLEAN DEFAULT FALSE,
-    year INTEGER NOT NULL,
-    
-    -- Soft Delete Fields
-    is_active BOOLEAN DEFAULT TRUE,
-    deleted_by UUID,
-    deleted_at TIMESTAMP,
-    deletion_reason TEXT,
-    reactivated_by UUID,
-    reactivated_at TIMESTAMP,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
-    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
-    FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL,
-    FOREIGN KEY (reactivated_by) REFERENCES users(id) ON DELETE SET NULL,
-    UNIQUE(user_id, leave_type_id, year),
-    CHECK (is_unlimited = TRUE OR remaining_days >= 0),
-    CHECK (is_active = FALSE OR (deleted_at IS NULL AND deleted_by IS NULL))
-);
-
--- Leave requests table (depends on users, leave_types) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS leave_requests (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    user_id UUID NOT NULL,
-    leave_type_id UUID NOT NULL,
-    start_date DATE NOT NULL,
-    end_date DATE NOT NULL,
-    total_days INTEGER NOT NULL,
-    reason TEXT NOT NULL,
-    
-    -- Two-Step Approval Workflow
-    status VARCHAR(30) DEFAULT 'pending_department_head' CHECK (status IN ('pending_department_head', 'approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr', 'cancelled')),
-    
-    -- Department Head Approval
-    department_head_approved_by UUID,
-    department_head_approved_at TIMESTAMP,
-    department_head_comments TEXT,
-    
-    -- HR Approval
-    hr_approved_by UUID,
-    hr_approved_at TIMESTAMP,
-    hr_comments TEXT,
-    
-    -- Cancellation Fields (for employee self-service)
-    cancelled_by UUID,
-    cancelled_at TIMESTAMP,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
-    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
-    FOREIGN KEY (department_head_approved_by) REFERENCES users(id) ON DELETE SET NULL,
-    FOREIGN KEY (hr_approved_by) REFERENCES users(id) ON DELETE SET NULL,
-    FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL,
-    CHECK (start_date <= end_date),
-    CHECK (total_days > 0),
-    CHECK (end_date >= CURRENT_DATE - INTERVAL '7 days')
-);
-
--- ===========================================
--- 5. CREATE BENEFITS TABLES (DOCUMENTATION ALIGNED)
--- ===========================================
-
--- Benefit types table (depends on benefit_categories) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS benefit_types (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    name VARCHAR(100) NOT NULL,
-    description TEXT,
-    category_id UUID NOT NULL,
-    value DECIMAL(10,2) NOT NULL,
-    frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('monthly', 'yearly')),
-    payment_month INTEGER,
-    payment_day INTEGER,
-    is_active BOOLEAN DEFAULT TRUE,
-    is_taxable BOOLEAN DEFAULT FALSE,
-    created_by UUID,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (category_id) REFERENCES benefit_categories(id) ON DELETE CASCADE,
-    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
-    CHECK (frequency = 'monthly' OR (payment_month IS NOT NULL AND payment_day IS NOT NULL)),
-    CHECK (payment_month IS NULL OR (payment_month >= 1 AND payment_month <= 12)),
-    CHECK (payment_day IS NULL OR (payment_day >= 1 AND payment_day <= 31)),
-    CHECK (value > 0)
-);
-
--- Employee benefits table (depends on users and benefit_types) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS employee_benefits (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    user_id UUID NOT NULL,
-    benefit_type_id UUID NOT NULL,
-    is_active BOOLEAN DEFAULT TRUE,
-    assigned_by UUID,
-    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    removed_by UUID,
-    removed_at TIMESTAMP,
-    removal_reason TEXT,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
-    FOREIGN KEY (benefit_type_id) REFERENCES benefit_types(id) ON DELETE CASCADE,
-    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
-    FOREIGN KEY (removed_by) REFERENCES users(id) ON DELETE SET NULL,
-    UNIQUE(user_id, benefit_type_id),
-    CHECK (is_active = FALSE OR removed_at IS NULL)
-);
-
--- ===========================================
--- 6. CREATE DEDUCTIONS TABLES (DOCUMENTATION ALIGNED)
--- ===========================================
-
--- Deduction types table (depends on deduction_categories) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS deduction_types (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    name VARCHAR(100) NOT NULL,
-    description TEXT,
-    category_id UUID NOT NULL,
-    is_active BOOLEAN DEFAULT TRUE,
-    created_by UUID,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (category_id) REFERENCES deduction_categories(id) ON DELETE CASCADE,
-    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
-);
-
--- Employee deductions table (depends on users and deduction_types) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS employee_deductions (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    user_id UUID NOT NULL,
-    deduction_type_id UUID NOT NULL,
-    
-    -- Loan Details
-    original_amount DECIMAL(12,2) NOT NULL,
-    remaining_balance DECIMAL(12,2) NOT NULL,
-    monthly_deduction DECIMAL(10,2) NOT NULL,
-    
-    -- Status and Tracking
-    is_active BOOLEAN DEFAULT TRUE,
-    loan_start_date DATE NOT NULL,
-    loan_end_date DATE,
-    last_payment_date DATE,
-    
-    -- Assignment Details
-    assigned_by UUID,
-    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    removed_by UUID,
-    removed_at TIMESTAMP,
-    removal_reason TEXT,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
-    FOREIGN KEY (deduction_type_id) REFERENCES deduction_types(id) ON DELETE CASCADE,
-    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
-    FOREIGN KEY (removed_by) REFERENCES users(id) ON DELETE SET NULL,
-    UNIQUE(user_id, deduction_type_id),
-    CHECK (original_amount > 0),
-    CHECK (remaining_balance >= 0),
-    CHECK (monthly_deduction > 0),
-    CHECK (remaining_balance <= original_amount),
-    CHECK (is_active = FALSE OR removed_at IS NULL)
-);
-
--- Deduction payments table (depends on employee_deductions) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS deduction_payments (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    employee_deduction_id UUID NOT NULL,
-    payroll_period_id UUID,
-    
-    -- Payment Details
-    payment_amount DECIMAL(10,2) NOT NULL,
-    payment_date DATE NOT NULL,
-    remaining_balance_after DECIMAL(12,2) NOT NULL,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (employee_deduction_id) REFERENCES employee_deductions(id) ON DELETE CASCADE,
-    CHECK (payment_amount > 0),
-    CHECK (remaining_balance_after >= 0)
-);
-
--- ===========================================
--- 7. CREATE PAYROLL TABLES (DOCUMENTATION ALIGNED)
--- ===========================================
-
--- Payroll periods table (independent) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS payroll_periods (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    period_name VARCHAR(50) NOT NULL,
-    start_date DATE NOT NULL,
-    end_date DATE NOT NULL,
-    total_working_days INTEGER NOT NULL,
-    total_working_hours DECIMAL(5,2) NOT NULL,
-    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'processing', 'department_review', 'hr_review', 'approved', 'distributed', 'completed')),
-    generated_at TIMESTAMP,
-    completed_at TIMESTAMP,
-    notes TEXT,
-    created_by UUID,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
-    CHECK (total_working_days > 0),
-    CHECK (total_working_hours > 0),
-    CHECK (end_date >= start_date)
-);
-
--- Payroll records table (depends on users and payroll_periods) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS payroll_records (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    payroll_period_id UUID NOT NULL,
-    user_id UUID NOT NULL,
-    
-    -- Basic Information
-    employee_name VARCHAR(255) NOT NULL,
-    employee_id_number VARCHAR(50) NOT NULL,
-    department_name VARCHAR(255) NOT NULL,
-    
-    -- Salary Information
-    monthly_salary DECIMAL(12,2) NOT NULL,
-    total_worked_hours DECIMAL(5,2) DEFAULT 0,
-    total_overtime_hours DECIMAL(5,2) DEFAULT 0,
-    total_hours DECIMAL(5,2) NOT NULL,
-    
-    -- Payroll Calculations
-    gross_pay DECIMAL(12,2) NOT NULL,
-    total_benefits DECIMAL(10,2) DEFAULT 0,
-    total_deductions DECIMAL(10,2) DEFAULT 0,
-    net_pay DECIMAL(12,2) NOT NULL,
-    
-    -- Status and Approval
-    status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'approved_by_department', 'approved_by_hr', 'hr_review_requested', 'distributed')),
-    department_head_id UUID,
-    department_head_approved_at TIMESTAMP,
-    hr_approved_at TIMESTAMP,
-    distributed_at TIMESTAMP,
-    department_head_notes TEXT,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (payroll_period_id) REFERENCES payroll_periods(id) ON DELETE CASCADE,
-    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
-    FOREIGN KEY (department_head_id) REFERENCES users(id) ON DELETE SET NULL,
-    CHECK (monthly_salary > 0),
-    CHECK (total_hours >= 0),
-    CHECK (gross_pay >= 0),
-    CHECK (net_pay >= 0)
-);
-
--- Payroll benefits table (depends on payroll_records and benefit_types) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS payroll_benefits (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    payroll_record_id UUID NOT NULL,
-    benefit_type_id UUID NOT NULL,
-    
-    -- Benefit Details
-    benefit_name VARCHAR(100) NOT NULL,
-    benefit_category VARCHAR(50) NOT NULL,
-    benefit_amount DECIMAL(10,2) NOT NULL,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
-    FOREIGN KEY (benefit_type_id) REFERENCES benefit_types(id) ON DELETE CASCADE,
-    CHECK (benefit_amount > 0)
-);
-
--- Payroll deductions table (depends on payroll_records and deduction_types) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS payroll_deductions (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    payroll_record_id UUID NOT NULL,
-    deduction_type_id UUID NOT NULL,
-    
-    -- Deduction Details
-    deduction_name VARCHAR(100) NOT NULL,
-    deduction_category VARCHAR(50) NOT NULL,
-    deduction_amount DECIMAL(10,2) NOT NULL,
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    
-    -- Constraints
-    FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
-    FOREIGN KEY (deduction_type_id) REFERENCES deduction_types(id) ON DELETE CASCADE,
-    CHECK (deduction_amount > 0)
-);
-
--- Payroll history table (depends on payroll_records) - ALIGNED WITH DOCUMENTATION
-CREATE TABLE IF NOT EXISTS payroll_history (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    payroll_period_id UUID NOT NULL,
-    action VARCHAR(50) NOT NULL CHECK (action IN ('generated', 'department_approved', 'hr_approved', 'distributed', 'reprocessed')),
-    performed_by UUID,
-    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    notes TEXT,
-    
-    -- Constraints
-    FOREIGN KEY (payroll_period_id) REFERENCES payroll_periods(id) ON DELETE CASCADE,
-    FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL
-);
-
--- ===========================================
--- 8. CREATE AUDIT AND LOGGING TABLES
--- ===========================================
-
--- Audit logs table (depends on users)
-CREATE TABLE IF NOT EXISTS audit_logs (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    user_id UUID,
-    action VARCHAR(100) NOT NULL,
-    table_name VARCHAR(100),
-    record_id UUID,
-    old_values JSONB,
-    new_values JSONB,
-    ip_address INET,
-    user_agent TEXT,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
-);
-
--- System logs table (independent)
-CREATE TABLE IF NOT EXISTS system_logs (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    level VARCHAR(20) NOT NULL CHECK (level IN ('error', 'warn', 'info', 'debug')),
-    message TEXT NOT NULL,
-    context JSONB,
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-);
-
--- Notifications table (depends on users)
-CREATE TABLE IF NOT EXISTS notifications (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
-    
-    -- Notification Details
-    title VARCHAR(255) NOT NULL,
-    message TEXT NOT NULL,
-    type VARCHAR(50) NOT NULL, -- 'leave_request', 'overtime_request', 'time_correction', 'payroll', 'system', 'info', 'success', 'warning', 'error'
-    
-    -- Related Entity (optional)
-    related_entity_type VARCHAR(50), -- 'leave_request', 'overtime_request', 'time_correction_request', 'payroll_record', 'employee', 'department'
-    related_entity_id UUID,
-    
-    -- Status
-    is_read BOOLEAN DEFAULT FALSE,
-    is_important BOOLEAN DEFAULT FALSE,
-    
-    -- Action (optional)
-    action_url VARCHAR(500),
-    action_text VARCHAR(100),
-    
-    -- Timestamps
-    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
-    read_at TIMESTAMP,
-    
-    -- Constraints
-    CHECK (type IN ('leave_request', 'overtime_request', 'time_correction', 'payroll', 'system', 'info', 'success', 'warning', 'error')),
-    CHECK (related_entity_type IN ('leave_request', 'overtime_request', 'time_correction_request', 'payroll_record', 'employee', 'department') OR related_entity_type IS NULL)
-);
-
--- ===========================================
--- 9. CREATE INDEXES FOR PERFORMANCE
--- ===========================================
-
--- User indexes
-CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
-CREATE INDEX IF NOT EXISTS idx_users_employee_id ON users(employee_id);
-CREATE INDEX IF NOT EXISTS idx_users_department_id ON users(department_id);
-CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
-CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);
-
--- Attendance indexes
-CREATE INDEX IF NOT EXISTS idx_attendance_records_user_id ON attendance_records(user_id);
-CREATE INDEX IF NOT EXISTS idx_attendance_records_date ON attendance_records(date);
-CREATE INDEX IF NOT EXISTS idx_attendance_records_user_date ON attendance_records(user_id, date);
-
--- Leave indexes
-CREATE INDEX IF NOT EXISTS idx_leave_requests_user_id ON leave_requests(user_id);
-CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
-CREATE INDEX IF NOT EXISTS idx_leave_requests_start_date ON leave_requests(start_date);
-CREATE INDEX IF NOT EXISTS idx_leave_requests_cancelled_status ON leave_requests(status) WHERE status = 'cancelled';
-
--- Payroll indexes
-CREATE INDEX IF NOT EXISTS idx_payroll_records_user_id ON payroll_records(user_id);
-CREATE INDEX IF NOT EXISTS idx_payroll_records_period_id ON payroll_records(payroll_period_id);
-CREATE INDEX IF NOT EXISTS idx_payroll_records_status ON payroll_records(status);
-
--- Audit indexes
-CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
-CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
-CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
-
--- System logs indexes
-CREATE INDEX IF NOT EXISTS idx_system_logs_level ON system_logs(level);
-CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at);
-
--- Notifications indexes
-CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
-CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
-CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
-CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);
-CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;
-
--- ===========================================
--- 10. CREATE TRIGGERS FOR UPDATED_AT
--- ===========================================
-
--- Function to update updated_at timestamp
-CREATE OR REPLACE FUNCTION update_updated_at_column()
-RETURNS TRIGGER AS $$
+--
+-- PostgreSQL database dump
+--
+
+\restrict M2afX67hs6H3Tw6Dss1om9OUh79SBUf1CzeqpezS1p57ZN2QldpJMoigpGPvOFe
+
+-- Dumped from database version 17.6 (Ubuntu 17.6-0ubuntu0.25.04.1)
+-- Dumped by pg_dump version 17.6 (Ubuntu 17.6-0ubuntu0.25.04.1)
+
+SET statement_timeout = 0;
+SET lock_timeout = 0;
+SET idle_in_transaction_session_timeout = 0;
+SET transaction_timeout = 0;
+SET client_encoding = 'UTF8';
+SET standard_conforming_strings = on;
+SELECT pg_catalog.set_config('search_path', '', false);
+SET check_function_bodies = false;
+SET xmloption = content;
+SET client_min_messages = warning;
+SET row_security = off;
+
+--
+-- Name: public; Type: SCHEMA; Schema: -; Owner: -
+--
+
+CREATE SCHEMA public;
+
+
+--
+-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
+--
+
+CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
+    LANGUAGE plpgsql
+    AS $$
 BEGIN
     NEW.updated_at = CURRENT_TIMESTAMP;
     RETURN NEW;
 END;
-$$ language 'plpgsql';
+$$;
 
--- Apply updated_at triggers to all tables
-CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON departments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-CREATE TRIGGER update_leave_types_updated_at BEFORE UPDATE ON leave_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-CREATE TRIGGER update_benefit_categories_updated_at BEFORE UPDATE ON benefit_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-CREATE TRIGGER update_deduction_categories_updated_at BEFORE UPDATE ON deduction_categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-CREATE TRIGGER update_benefit_types_updated_at BEFORE UPDATE ON benefit_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-CREATE TRIGGER update_deduction_types_updated_at BEFORE UPDATE ON deduction_types FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-
--- ===========================================
--- 11. CREATE VIEWS FOR COMMON QUERIES
--- ===========================================
-
--- Employee summary view - ALIGNED WITH DOCUMENTATION
-CREATE OR REPLACE VIEW employee_summary AS
-SELECT 
-    u.id,
-    u.employee_id,
-    u.email,
-    u.full_name,
-    u.position,
-    u.role,
-    u.is_active,
-    d.name as department_name
-FROM users u
-LEFT JOIN departments d ON u.department_id = d.id
-WHERE u.role IN ('department_head', 'employee');
-
--- Attendance summary view - ALIGNED WITH DOCUMENTATION
-CREATE OR REPLACE VIEW attendance_summary AS
-SELECT 
-    u.id as user_id,
+
+SET default_tablespace = '';
+
+SET default_table_access_method = heap;
+
+--
+-- Name: attendance_records; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.attendance_records (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    user_id uuid NOT NULL,
+    date date NOT NULL,
+    morning_login_time time without time zone,
+    morning_logout_time time without time zone,
+    morning_hours_worked numeric(4,2) DEFAULT 0,
+    morning_late_deduction_hours numeric(4,2) DEFAULT 0,
+    afternoon_login_time time without time zone,
+    afternoon_logout_time time without time zone,
+    afternoon_hours_worked numeric(4,2) DEFAULT 0,
+    afternoon_late_deduction_hours numeric(4,2) DEFAULT 0,
+    total_hours_worked numeric(4,2) DEFAULT 0,
+    total_late_deduction_hours numeric(4,2) DEFAULT 0,
+    status character varying(20) DEFAULT 'present'::character varying,
+    leave_request_id uuid,
+    leave_type_name character varying(100),
+    notes text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    morning_login_captured_image text,
+    morning_logout_captured_image text,
+    afternoon_login_captured_image text,
+    afternoon_logout_captured_image text,
+    CONSTRAINT attendance_records_afternoon_hours_worked_check CHECK (((afternoon_hours_worked >= (0)::numeric) AND (afternoon_hours_worked <= (4)::numeric))),
+    CONSTRAINT attendance_records_morning_hours_worked_check CHECK (((morning_hours_worked >= (0)::numeric) AND (morning_hours_worked <= (4)::numeric))),
+    CONSTRAINT attendance_records_status_check CHECK (((status)::text = ANY ((ARRAY['present'::character varying, 'absent'::character varying, 'late'::character varying, 'half_day'::character varying, 'on_leave'::character varying])::text[]))),
+    CONSTRAINT attendance_records_total_hours_worked_check CHECK (((total_hours_worked >= (0)::numeric) AND (total_hours_worked <= (8)::numeric)))
+);
+
+
+--
+-- Name: COLUMN attendance_records.morning_login_captured_image; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.attendance_records.morning_login_captured_image IS 'Base64 encoded image or file path of captured morning login photo';
+
+
+--
+-- Name: COLUMN attendance_records.morning_logout_captured_image; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.attendance_records.morning_logout_captured_image IS 'Base64 encoded image or file path of captured morning logout photo';
+
+
+--
+-- Name: COLUMN attendance_records.afternoon_login_captured_image; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.attendance_records.afternoon_login_captured_image IS 'Base64 encoded image or file path of captured afternoon login photo';
+
+
+--
+-- Name: COLUMN attendance_records.afternoon_logout_captured_image; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.attendance_records.afternoon_logout_captured_image IS 'Base64 encoded image or file path of captured afternoon logout photo';
+
+
+--
+-- Name: users; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.users (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    email character varying(255) NOT NULL,
+    password_hash character varying(255) NOT NULL,
+    full_name character varying(255) NOT NULL,
+    "position" character varying(255),
+    role character varying(20) NOT NULL,
+    department_id uuid,
+    employee_id character varying(50),
+    monthly_salary numeric(12,2),
+    is_active boolean DEFAULT true,
+    email_verified boolean DEFAULT false,
+    password_reset_token character varying(255),
+    password_reset_expires timestamp without time zone,
+    setup_token text,
+    setup_token_expires timestamp without time zone,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    gender character varying(10),
+    CONSTRAINT check_gender CHECK ((((gender)::text = ANY ((ARRAY['male'::character varying, 'female'::character varying])::text[])) OR (gender IS NULL))),
+    CONSTRAINT users_check CHECK ((((role)::text = 'employee'::text) OR (employee_id IS NULL))),
+    CONSTRAINT users_check1 CHECK ((((role)::text = 'employee'::text) OR (monthly_salary IS NULL))),
+    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['hr'::character varying, 'department_head'::character varying, 'employee'::character varying])::text[])))
+);
+
+
+--
+-- Name: TABLE users; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON TABLE public.users IS 'System users including HR, Department Heads, and Employees';
+
+
+--
+-- Name: attendance_summary; Type: VIEW; Schema: public; Owner: -
+--
+
+CREATE VIEW public.attendance_summary AS
+ SELECT u.id AS user_id,
     u.employee_id,
-    u.full_name as employee_name,
+    u.full_name AS employee_name,
     ar.date,
     ar.morning_login_time,
     ar.morning_logout_time,
@@ -717,111 +159,1545 @@
     ar.afternoon_logout_time,
     ar.total_hours_worked,
     ar.status
-FROM users u
-JOIN attendance_records ar ON u.id = ar.user_id
-ORDER BY ar.date DESC;
-
--- Leave balance summary view - ALIGNED WITH DOCUMENTATION
-CREATE OR REPLACE VIEW leave_balance_summary AS
-SELECT 
-    u.id as user_id,
+   FROM (public.users u
+     JOIN public.attendance_records ar ON ((u.id = ar.user_id)))
+  ORDER BY ar.date DESC;
+
+
+--
+-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.audit_logs (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    user_id uuid,
+    action character varying(100) NOT NULL,
+    table_name character varying(100),
+    record_id uuid,
+    old_values jsonb,
+    new_values jsonb,
+    ip_address inet,
+    user_agent text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
+);
+
+
+--
+-- Name: benefit_categories; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.benefit_categories (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    name character varying(100) NOT NULL,
+    description text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
+);
+
+
+--
+-- Name: benefit_types; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.benefit_types (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    name character varying(100) NOT NULL,
+    description text,
+    category_id uuid NOT NULL,
+    value numeric(10,2) NOT NULL,
+    frequency character varying(20) NOT NULL,
+    payment_month integer,
+    payment_day integer,
+    is_active boolean DEFAULT true,
+    is_taxable boolean DEFAULT false,
+    created_by uuid,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT benefit_types_check CHECK ((((frequency)::text = 'monthly'::text) OR ((payment_month IS NOT NULL) AND (payment_day IS NOT NULL)))),
+    CONSTRAINT benefit_types_frequency_check CHECK (((frequency)::text = ANY ((ARRAY['monthly'::character varying, 'yearly'::character varying])::text[]))),
+    CONSTRAINT benefit_types_payment_day_check CHECK (((payment_day IS NULL) OR ((payment_day >= 1) AND (payment_day <= 31)))),
+    CONSTRAINT benefit_types_payment_month_check CHECK (((payment_month IS NULL) OR ((payment_month >= 1) AND (payment_month <= 12)))),
+    CONSTRAINT benefit_types_value_check CHECK ((value > (0)::numeric))
+);
+
+
+--
+-- Name: deduction_categories; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.deduction_categories (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    name character varying(100) NOT NULL,
+    description text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
+);
+
+
+--
+-- Name: deduction_payments; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.deduction_payments (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    employee_deduction_id uuid NOT NULL,
+    payroll_period_id uuid,
+    payment_amount numeric(10,2) NOT NULL,
+    payment_date date NOT NULL,
+    remaining_balance_after numeric(12,2) NOT NULL,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT deduction_payments_payment_amount_check CHECK ((payment_amount > (0)::numeric)),
+    CONSTRAINT deduction_payments_remaining_balance_after_check CHECK ((remaining_balance_after >= (0)::numeric))
+);
+
+
+--
+-- Name: deduction_types; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.deduction_types (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    name character varying(100) NOT NULL,
+    description text,
+    category_id uuid NOT NULL,
+    is_active boolean DEFAULT true,
+    created_by uuid,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
+);
+
+
+--
+-- Name: departments; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.departments (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    name character varying(100) NOT NULL,
+    description text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
+);
+
+
+--
+-- Name: TABLE departments; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON TABLE public.departments IS 'Organizational departments with department head assignments';
+
+
+--
+-- Name: employee_benefits; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.employee_benefits (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    user_id uuid NOT NULL,
+    benefit_type_id uuid NOT NULL,
+    is_active boolean DEFAULT true,
+    assigned_by uuid,
+    assigned_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    removed_by uuid,
+    removed_at timestamp without time zone,
+    removal_reason text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT employee_benefits_check CHECK (((is_active = false) OR (removed_at IS NULL)))
+);
+
+
+--
+-- Name: TABLE employee_benefits; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON TABLE public.employee_benefits IS 'Individual employee benefit assignments';
+
+
+--
+-- Name: employee_deductions; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.employee_deductions (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    user_id uuid NOT NULL,
+    deduction_type_id uuid NOT NULL,
+    original_amount numeric(12,2) NOT NULL,
+    remaining_balance numeric(12,2) NOT NULL,
+    monthly_deduction numeric(10,2) NOT NULL,
+    is_active boolean DEFAULT true,
+    loan_start_date date NOT NULL,
+    loan_end_date date,
+    last_payment_date date,
+    assigned_by uuid,
+    assigned_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    removed_by uuid,
+    removed_at timestamp without time zone,
+    removal_reason text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT employee_deductions_check CHECK ((remaining_balance <= original_amount)),
+    CONSTRAINT employee_deductions_check1 CHECK (((is_active = false) OR (removed_at IS NULL))),
+    CONSTRAINT employee_deductions_monthly_deduction_check CHECK ((monthly_deduction > (0)::numeric)),
+    CONSTRAINT employee_deductions_original_amount_check CHECK ((original_amount > (0)::numeric)),
+    CONSTRAINT employee_deductions_remaining_balance_check CHECK ((remaining_balance >= (0)::numeric))
+);
+
+
+--
+-- Name: employee_leave_balances; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.employee_leave_balances (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    user_id uuid NOT NULL,
+    leave_type_id uuid NOT NULL,
+    remaining_days integer DEFAULT 0,
+    is_unlimited boolean DEFAULT false,
+    year integer NOT NULL,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    is_active boolean DEFAULT true,
+    deleted_by uuid,
+    deleted_at timestamp without time zone,
+    deletion_reason text,
+    reactivated_by uuid,
+    reactivated_at timestamp without time zone,
+    CONSTRAINT check_employee_leave_balances_soft_delete CHECK (((is_active = false) OR ((deleted_at IS NULL) AND (deleted_by IS NULL)))),
+    CONSTRAINT employee_leave_balances_check CHECK (((is_unlimited = true) OR (remaining_days >= 0)))
+);
+
+
+--
+-- Name: TABLE employee_leave_balances; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON TABLE public.employee_leave_balances IS 'Employee leave balances for each leave type per year';
+
+
+--
+-- Name: employee_summary; Type: VIEW; Schema: public; Owner: -
+--
+
+CREATE VIEW public.employee_summary AS
+ SELECT u.id,
     u.employee_id,
-    u.full_name as employee_name,
-    lt.name as leave_type,
+    u.email,
+    u.full_name,
+    u."position",
+    u.role,
+    u.is_active,
+    d.name AS department_name
+   FROM (public.users u
+     LEFT JOIN public.departments d ON ((u.department_id = d.id)))
+  WHERE ((u.role)::text = ANY ((ARRAY['department_head'::character varying, 'employee'::character varying])::text[]));
+
+
+--
+-- Name: id_cards; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.id_cards (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    employee_id uuid NOT NULL,
+    qr_code_data character varying(255) NOT NULL,
+    qr_code_image_path character varying(500),
+    id_card_image_path character varying(500),
+    generated_by uuid,
+    generated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    is_active boolean DEFAULT true
+);
+
+
+--
+-- Name: kiosks; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.kiosks (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    name character varying(100) NOT NULL,
+    location character varying(255),
+    api_key character varying(128) NOT NULL,
+    is_active boolean DEFAULT true NOT NULL,
+    ip_address character varying(45),
+    last_seen_at timestamp without time zone,
+    last_ip_address character varying(45),
+    created_at timestamp without time zone DEFAULT now() NOT NULL,
+    updated_at timestamp without time zone DEFAULT now() NOT NULL
+);
+
+
+--
+-- Name: TABLE kiosks; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON TABLE public.kiosks IS 'Registered kiosk terminals allowed to access public kiosk endpoints';
+
+
+--
+-- Name: COLUMN kiosks.api_key; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.kiosks.api_key IS 'Shared secret for kiosk authentication; treat as sensitive';
+
+
+--
+-- Name: leave_types; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.leave_types (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    name character varying(100) NOT NULL,
+    description text,
+    is_unlimited boolean DEFAULT false,
+    default_days integer DEFAULT 0,
+    is_gender_specific boolean DEFAULT false,
+    applicable_gender character varying(10),
+    created_by uuid,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT leave_types_applicable_gender_check CHECK ((((applicable_gender)::text = ANY ((ARRAY['male'::character varying, 'female'::character varying])::text[])) OR (applicable_gender IS NULL))),
+    CONSTRAINT leave_types_check CHECK (((is_unlimited = true) OR (default_days > 0)))
+);
+
+
+--
+-- Name: leave_balance_summary; Type: VIEW; Schema: public; Owner: -
+--
+
+CREATE VIEW public.leave_balance_summary AS
+ SELECT u.id AS user_id,
+    u.employee_id,
+    u.full_name AS employee_name,
+    lt.name AS leave_type,
     elb.year,
     elb.remaining_days,
     elb.is_unlimited
-FROM users u
-JOIN employee_leave_balances elb ON u.id = elb.user_id
-JOIN leave_types lt ON elb.leave_type_id = lt.id
-ORDER BY u.employee_id, lt.name;
-
--- ===========================================
--- 12. INSERT INITIAL DATA
--- ===========================================
-
--- Insert default departments
-INSERT INTO departments (name, description) VALUES
-('Human Resources', 'Human Resources Department'),
-('Information Technology', 'Information Technology Department'),
-('Finance', 'Finance and Accounting Department'),
-('Operations', 'Operations Department'),
-('Marketing', 'Marketing and Sales Department')
-ON CONFLICT (name) DO NOTHING;
-
--- Insert default leave types
-INSERT INTO leave_types (name, description, is_unlimited, default_days, is_gender_specific, applicable_gender) VALUES
-('Sick Leave', 'Medical leave for illness or health issues', true, 0, false, NULL),
-('Vacation Leave', 'Annual vacation leave', false, 15, false, NULL),
-('Personal Leave', 'Personal time off', false, 5, false, NULL),
-('Emergency Leave', 'Emergency situations', true, 0, false, NULL),
-('Maternity Leave', 'Maternity leave for female employees', false, 90, true, 'female'),
-('Paternity Leave', 'Paternity leave for male employees', false, 7, true, 'male')
-ON CONFLICT (name) DO NOTHING;
-
--- Insert default benefit categories
-INSERT INTO benefit_categories (name, description) VALUES
-('Allowances', 'Monthly allowances and benefits'),
-('Bonuses', 'Annual bonuses and incentives'),
-('Insurance', 'Health and life insurance benefits'),
-('Perks', 'Additional perks and benefits')
-ON CONFLICT (name) DO NOTHING;
-
--- Insert default benefit types
-INSERT INTO benefit_types (name, description, category_id, value, frequency, payment_month, payment_day, is_taxable) VALUES
-('PERA', 'Personal Economic Relief Allowance', (SELECT id FROM benefit_categories WHERE name = 'Allowances'), 2000.00, 'monthly', NULL, NULL, false),
-('Transportation Allowance', 'Monthly transportation allowance', (SELECT id FROM benefit_categories WHERE name = 'Allowances'), 1500.00, 'monthly', NULL, NULL, true),
-('Hazard Pay', 'Monthly hazard pay allowance', (SELECT id FROM benefit_categories WHERE name = 'Allowances'), 3000.00, 'monthly', NULL, NULL, true),
-('Christmas Bonus', 'Annual Christmas bonus', (SELECT id FROM benefit_categories WHERE name = 'Bonuses'), 5000.00, 'yearly', 12, 25, false)
-ON CONFLICT DO NOTHING;
-
--- Insert default deduction categories
-INSERT INTO deduction_categories (name, description) VALUES
-('GIS Loans', 'Government Insurance System loans'),
-('HDMF Loans', 'Home Development Mutual Fund loans'),
-('Bank Loans', 'Individual bank loans'),
-('Tax Deductions', 'Government tax deductions')
-ON CONFLICT (name) DO NOTHING;
-
--- Insert default deduction types
-INSERT INTO deduction_types (name, description, category_id) VALUES
-('CONSOL', 'Consolidated loan', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
-('EML', 'Emergency loan', (SELECT id FROM deduction_categories WHERE name = 'GIS Loans')),
-('MPL', 'Multi-purpose loan', (SELECT id FROM deduction_categories WHERE name = 'HDMF Loans')),
-('CAL', 'Calamity loan', (SELECT id FROM deduction_categories WHERE name = 'HDMF Loans')),
-('Income Tax', 'Government income tax', (SELECT id FROM deduction_categories WHERE name = 'Tax Deductions')),
-('SSS Contribution', 'Social Security System contribution', (SELECT id FROM deduction_categories WHERE name = 'Tax Deductions'))
-ON CONFLICT DO NOTHING;
-
--- ===========================================
--- 13. UPDATE SCHEMA VERSION
--- ===========================================
-
--- Create schema_versions table first
-CREATE TABLE IF NOT EXISTS schema_versions (
-    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
-    version VARCHAR(20) NOT NULL UNIQUE,
-    description TEXT,
-    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-);
-
--- Insert HR admin user (for initial setup)
-INSERT INTO users (email, password_hash, full_name, role, department_id, is_active, email_verified) VALUES
-('hr@company.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBdX4vN9cF4J8i', 'HR Administrator', 'hr', (SELECT id FROM departments WHERE name = 'Human Resources'), true, true)
-ON CONFLICT (email) DO NOTHING;
-
--- Insert schema version record
-INSERT INTO schema_versions (version, description) VALUES ('1.3.2', 'Documentation-aligned database schema with all tables, indexes, initial data, leave request cancellation support, payroll workflow improvements, department head notes for HR review requests, and multi-department payroll review support (VARCHAR(30) for payroll_records.status with hr_review_requested status)')
-ON CONFLICT (version) DO UPDATE SET 
-    description = EXCLUDED.description,
-    applied_at = CURRENT_TIMESTAMP;
-
--- ===========================================
--- SCHEMA CREATION COMPLETE
--- ===========================================
-
--- Display summary
-SELECT 'HR Management System Database Schema Created Successfully!' as status;
-SELECT 'Total tables created: ' || COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
-SELECT 'Total views created: ' || COUNT(*) as view_count FROM information_schema.views WHERE table_schema = 'public';
-SELECT 'Total indexes created: ' || COUNT(*) as index_count FROM pg_indexes WHERE schemaname = 'public';
+   FROM ((public.users u
+     JOIN public.employee_leave_balances elb ON ((u.id = elb.user_id)))
+     JOIN public.leave_types lt ON ((elb.leave_type_id = lt.id)))
+  ORDER BY u.employee_id, lt.name;
+
+
+--
+-- Name: leave_requests; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.leave_requests (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    user_id uuid NOT NULL,
+    leave_type_id uuid NOT NULL,
+    start_date date NOT NULL,
+    end_date date NOT NULL,
+    total_days integer NOT NULL,
+    reason text NOT NULL,
+    status character varying(30) DEFAULT 'pending_department_head'::character varying,
+    department_head_approved_by uuid,
+    department_head_approved_at timestamp without time zone,
+    department_head_comments text,
+    hr_approved_by uuid,
+    hr_approved_at timestamp without time zone,
+    hr_comments text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    cancelled_by uuid,
+    cancelled_at timestamp without time zone,
+    CONSTRAINT leave_requests_check CHECK ((start_date <= end_date)),
+    CONSTRAINT leave_requests_end_date_check CHECK ((end_date >= (CURRENT_DATE - '7 days'::interval))),
+    CONSTRAINT leave_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending_department_head'::character varying, 'approved_department_head'::character varying, 'approved_hr'::character varying, 'denied_department_head'::character varying, 'denied_hr'::character varying, 'cancelled'::character varying])::text[]))),
+    CONSTRAINT leave_requests_total_days_check CHECK ((total_days > 0))
+);
+
+
+--
+-- Name: notifications; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.notifications (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    user_id uuid NOT NULL,
+    title character varying(255) NOT NULL,
+    message text NOT NULL,
+    type character varying(50) NOT NULL,
+    related_entity_type character varying(50),
+    related_entity_id uuid,
+    is_read boolean DEFAULT false,
+    is_important boolean DEFAULT false,
+    action_url character varying(500),
+    action_text character varying(100),
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    read_at timestamp without time zone,
+    CONSTRAINT notifications_related_entity_type_check CHECK ((((related_entity_type)::text = ANY ((ARRAY['leave_request'::character varying, 'overtime_request'::character varying, 'time_correction_request'::character varying, 'payroll_record'::character varying, 'employee'::character varying, 'department'::character varying])::text[])) OR (related_entity_type IS NULL))),
+    CONSTRAINT notifications_type_check CHECK (((type)::text = ANY ((ARRAY['leave_request'::character varying, 'overtime_request'::character varying, 'time_correction'::character varying, 'payroll'::character varying, 'system'::character varying, 'info'::character varying, 'success'::character varying, 'warning'::character varying, 'error'::character varying])::text[])))
+);
+
+
+--
+-- Name: TABLE notifications; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON TABLE public.notifications IS 'System notifications for users';
+
+
+--
+-- Name: COLUMN notifications.type; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.notifications.type IS 'Type of notification: leave_request, overtime_request, time_correction, payroll, system, info, success, warning, error';
+
+
+--
+-- Name: COLUMN notifications.related_entity_type; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.notifications.related_entity_type IS 'Type of related entity for context: leave_request, overtime_request, time_correction_request, payroll_record, employee, department';
+
+
+--
+-- Name: COLUMN notifications.related_entity_id; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.notifications.related_entity_id IS 'ID of related entity for context';
+
+
+--
+-- Name: COLUMN notifications.is_important; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.notifications.is_important IS 'Whether this is an important/urgent notification';
+
+
+--
+-- Name: COLUMN notifications.action_url; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.notifications.action_url IS 'URL to navigate to when notification is clicked';
+
+
+--
+-- Name: COLUMN notifications.action_text; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.notifications.action_text IS 'Text for action button (e.g., "View Request", "Approve")';
+
+
+--
+-- Name: overtime_requests; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.overtime_requests (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    user_id uuid NOT NULL,
+    date date NOT NULL,
+    requested_hours numeric(4,2) NOT NULL,
+    approved_hours numeric(4,2) DEFAULT 0,
+    start_time time without time zone,
+    end_time time without time zone,
+    reason text NOT NULL,
+    status character varying(20) DEFAULT 'pending'::character varying,
+    requested_by uuid,
+    approved_by uuid,
+    approved_at timestamp without time zone,
+    approval_notes text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT overtime_requests_check CHECK (((approved_hours >= (0)::numeric) AND (approved_hours <= requested_hours))),
+    CONSTRAINT overtime_requests_requested_hours_check CHECK (((requested_hours > (0)::numeric) AND (requested_hours <= (12)::numeric))),
+    CONSTRAINT overtime_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'denied'::character varying])::text[])))
+);
+
+
+--
+-- Name: payroll_benefits; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.payroll_benefits (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    payroll_record_id uuid NOT NULL,
+    benefit_type_id uuid NOT NULL,
+    benefit_name character varying(100) NOT NULL,
+    benefit_category character varying(50) NOT NULL,
+    benefit_amount numeric(10,2) NOT NULL,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT payroll_benefits_benefit_amount_check CHECK ((benefit_amount > (0)::numeric))
+);
+
+
+--
+-- Name: payroll_deductions; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.payroll_deductions (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    payroll_record_id uuid NOT NULL,
+    deduction_type_id uuid NOT NULL,
+    deduction_name character varying(100) NOT NULL,
+    deduction_category character varying(50) NOT NULL,
+    deduction_amount numeric(10,2) NOT NULL,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT payroll_deductions_deduction_amount_check CHECK ((deduction_amount > (0)::numeric))
+);
+
+
+--
+-- Name: payroll_history; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.payroll_history (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    payroll_period_id uuid NOT NULL,
+    action character varying(50) NOT NULL,
+    performed_by uuid,
+    performed_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    notes text,
+    CONSTRAINT payroll_history_action_check CHECK (((action)::text = ANY ((ARRAY['generated'::character varying, 'department_approved'::character varying, 'hr_approved'::character varying, 'distributed'::character varying, 'reprocessed'::character varying])::text[])))
+);
+
+
+--
+-- Name: payroll_periods; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.payroll_periods (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    period_name character varying(50) NOT NULL,
+    start_date date NOT NULL,
+    end_date date NOT NULL,
+    total_working_days integer NOT NULL,
+    total_working_hours numeric(5,2) NOT NULL,
+    status character varying(20) DEFAULT 'draft'::character varying,
+    generated_at timestamp without time zone,
+    completed_at timestamp without time zone,
+    created_by uuid,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    notes text,
+    CONSTRAINT payroll_periods_check CHECK ((end_date >= start_date)),
+    CONSTRAINT payroll_periods_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'processing'::character varying, 'department_review'::character varying, 'hr_review'::character varying, 'approved'::character varying, 'distributed'::character varying, 'completed'::character varying])::text[]))),
+    CONSTRAINT payroll_periods_total_working_days_check CHECK ((total_working_days > 0)),
+    CONSTRAINT payroll_periods_total_working_hours_check CHECK ((total_working_hours > (0)::numeric))
+);
+
+
+--
+-- Name: COLUMN payroll_periods.notes; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.payroll_periods.notes IS 'Notes for payroll period, including multi-department review requests and comments from department heads';
+
+
+--
+-- Name: payroll_records; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.payroll_records (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    payroll_period_id uuid NOT NULL,
+    user_id uuid NOT NULL,
+    employee_name character varying(255) NOT NULL,
+    employee_id_number character varying(50) NOT NULL,
+    department_name character varying(255) NOT NULL,
+    monthly_salary numeric(12,2) NOT NULL,
+    total_worked_hours numeric(5,2) DEFAULT 0,
+    total_overtime_hours numeric(5,2) DEFAULT 0,
+    total_hours numeric(5,2) NOT NULL,
+    gross_pay numeric(12,2) NOT NULL,
+    total_benefits numeric(10,2) DEFAULT 0,
+    total_deductions numeric(10,2) DEFAULT 0,
+    net_pay numeric(12,2) NOT NULL,
+    status character varying(30) DEFAULT 'pending'::character varying,
+    department_head_id uuid,
+    department_head_approved_at timestamp without time zone,
+    hr_approved_at timestamp without time zone,
+    distributed_at timestamp without time zone,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    department_head_notes text,
+    CONSTRAINT payroll_records_gross_pay_check CHECK ((gross_pay >= (0)::numeric)),
+    CONSTRAINT payroll_records_monthly_salary_check CHECK ((monthly_salary > (0)::numeric)),
+    CONSTRAINT payroll_records_net_pay_check CHECK ((net_pay >= (0)::numeric)),
+    CONSTRAINT payroll_records_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved_by_department'::character varying, 'approved_by_hr'::character varying, 'hr_review_requested'::character varying, 'distributed'::character varying])::text[]))),
+    CONSTRAINT payroll_records_total_hours_check CHECK ((total_hours >= (0)::numeric))
+);
+
+
+--
+-- Name: COLUMN payroll_records.department_head_notes; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON COLUMN public.payroll_records.department_head_notes IS 'Comments or notes from department head when requesting HR review or approving payroll';
+
+
+--
+-- Name: schema_versions; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.schema_versions (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    version character varying(20) NOT NULL,
+    description text,
+    applied_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
+);
+
+
+--
+-- Name: system_logs; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.system_logs (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    level character varying(20) NOT NULL,
+    message text NOT NULL,
+    context jsonb,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT system_logs_level_check CHECK (((level)::text = ANY ((ARRAY['error'::character varying, 'warn'::character varying, 'info'::character varying, 'debug'::character varying])::text[])))
+);
+
+
+--
+-- Name: time_correction_requests; Type: TABLE; Schema: public; Owner: -
+--
+
+CREATE TABLE public.time_correction_requests (
+    id uuid DEFAULT gen_random_uuid() NOT NULL,
+    user_id uuid NOT NULL,
+    attendance_record_id uuid NOT NULL,
+    correction_type character varying(20) NOT NULL,
+    requested_time time without time zone NOT NULL,
+    reason text NOT NULL,
+    approved_time time without time zone,
+    status character varying(20) DEFAULT 'pending'::character varying,
+    approved_by uuid,
+    approved_at timestamp without time zone,
+    approval_comments text,
+    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
+    CONSTRAINT time_correction_requests_correction_type_check CHECK (((correction_type)::text = ANY ((ARRAY['morning_in'::character varying, 'morning_out'::character varying, 'afternoon_in'::character varying, 'afternoon_out'::character varying])::text[]))),
+    CONSTRAINT time_correction_requests_requested_time_check CHECK (((requested_time >= '06:00:00'::time without time zone) AND (requested_time <= '20:00:00'::time without time zone))),
+    CONSTRAINT time_correction_requests_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'denied'::character varying])::text[])))
+);
+
+
+--
+-- Name: CONSTRAINT time_correction_requests_requested_time_check ON time_correction_requests; Type: COMMENT; Schema: public; Owner: -
+--
+
+COMMENT ON CONSTRAINT time_correction_requests_requested_time_check ON public.time_correction_requests IS 'Allows time corrections between 06:00 and 20:00 to accommodate various work schedules';
+
+
+--
+-- Name: attendance_records attendance_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.attendance_records
+    ADD CONSTRAINT attendance_records_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: attendance_records attendance_records_user_id_date_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.attendance_records
+    ADD CONSTRAINT attendance_records_user_id_date_key UNIQUE (user_id, date);
+
+
+--
+-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.audit_logs
+    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: benefit_categories benefit_categories_name_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.benefit_categories
+    ADD CONSTRAINT benefit_categories_name_key UNIQUE (name);
+
+
+--
+-- Name: benefit_categories benefit_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.benefit_categories
+    ADD CONSTRAINT benefit_categories_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: benefit_types benefit_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.benefit_types
+    ADD CONSTRAINT benefit_types_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: deduction_categories deduction_categories_name_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.deduction_categories
+    ADD CONSTRAINT deduction_categories_name_key UNIQUE (name);
+
+
+--
+-- Name: deduction_categories deduction_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.deduction_categories
+    ADD CONSTRAINT deduction_categories_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: deduction_payments deduction_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.deduction_payments
+    ADD CONSTRAINT deduction_payments_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: deduction_types deduction_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.deduction_types
+    ADD CONSTRAINT deduction_types_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: departments departments_name_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.departments
+    ADD CONSTRAINT departments_name_key UNIQUE (name);
+
+
+--
+-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.departments
+    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: employee_benefits employee_benefits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_benefits
+    ADD CONSTRAINT employee_benefits_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: employee_benefits employee_benefits_user_id_benefit_type_id_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_benefits
+    ADD CONSTRAINT employee_benefits_user_id_benefit_type_id_key UNIQUE (user_id, benefit_type_id);
+
+
+--
+-- Name: employee_deductions employee_deductions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_deductions
+    ADD CONSTRAINT employee_deductions_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: employee_deductions employee_deductions_user_id_deduction_type_id_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_deductions
+    ADD CONSTRAINT employee_deductions_user_id_deduction_type_id_key UNIQUE (user_id, deduction_type_id);
+
+
+--
+-- Name: employee_leave_balances employee_leave_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_leave_balances
+    ADD CONSTRAINT employee_leave_balances_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: employee_leave_balances employee_leave_balances_user_id_leave_type_id_year_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_leave_balances
+    ADD CONSTRAINT employee_leave_balances_user_id_leave_type_id_year_key UNIQUE (user_id, leave_type_id, year);
+
+
+--
+-- Name: id_cards id_cards_employee_id_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.id_cards
+    ADD CONSTRAINT id_cards_employee_id_key UNIQUE (employee_id);
+
+
+--
+-- Name: id_cards id_cards_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.id_cards
+    ADD CONSTRAINT id_cards_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: kiosks kiosks_api_key_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.kiosks
+    ADD CONSTRAINT kiosks_api_key_key UNIQUE (api_key);
+
+
+--
+-- Name: kiosks kiosks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.kiosks
+    ADD CONSTRAINT kiosks_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: leave_requests leave_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.leave_requests
+    ADD CONSTRAINT leave_requests_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: leave_types leave_types_name_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.leave_types
+    ADD CONSTRAINT leave_types_name_key UNIQUE (name);
+
+
+--
+-- Name: leave_types leave_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.leave_types
+    ADD CONSTRAINT leave_types_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.notifications
+    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: overtime_requests overtime_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.overtime_requests
+    ADD CONSTRAINT overtime_requests_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: payroll_benefits payroll_benefits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_benefits
+    ADD CONSTRAINT payroll_benefits_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: payroll_deductions payroll_deductions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_deductions
+    ADD CONSTRAINT payroll_deductions_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: payroll_history payroll_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_history
+    ADD CONSTRAINT payroll_history_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: payroll_periods payroll_periods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_periods
+    ADD CONSTRAINT payroll_periods_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: payroll_records payroll_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_records
+    ADD CONSTRAINT payroll_records_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: schema_versions schema_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.schema_versions
+    ADD CONSTRAINT schema_versions_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: schema_versions schema_versions_version_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.schema_versions
+    ADD CONSTRAINT schema_versions_version_key UNIQUE (version);
+
+
+--
+-- Name: system_logs system_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.system_logs
+    ADD CONSTRAINT system_logs_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: time_correction_requests time_correction_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.time_correction_requests
+    ADD CONSTRAINT time_correction_requests_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: time_correction_requests time_correction_requests_user_id_attendance_record_id_corre_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.time_correction_requests
+    ADD CONSTRAINT time_correction_requests_user_id_attendance_record_id_corre_key UNIQUE (user_id, attendance_record_id, correction_type);
+
+
+--
+-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.users
+    ADD CONSTRAINT users_email_key UNIQUE (email);
+
+
+--
+-- Name: users users_employee_id_key; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.users
+    ADD CONSTRAINT users_employee_id_key UNIQUE (employee_id);
+
+
+--
+-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.users
+    ADD CONSTRAINT users_pkey PRIMARY KEY (id);
+
+
+--
+-- Name: idx_attendance_records_date; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_attendance_records_date ON public.attendance_records USING btree (date);
+
+
+--
+-- Name: idx_attendance_records_user_date; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_attendance_records_user_date ON public.attendance_records USING btree (user_id, date);
+
+
+--
+-- Name: idx_attendance_records_user_id; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_attendance_records_user_id ON public.attendance_records USING btree (user_id);
+
+
+--
+-- Name: idx_audit_logs_action; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_audit_logs_action ON public.audit_logs USING btree (action);
+
+
+--
+-- Name: idx_audit_logs_created_at; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at);
+
+
+--
+-- Name: idx_audit_logs_user_id; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id);
+
+
+--
+-- Name: idx_kiosks_is_active; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_kiosks_is_active ON public.kiosks USING btree (is_active);
+
+
+--
+-- Name: idx_kiosks_last_seen_at; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_kiosks_last_seen_at ON public.kiosks USING btree (last_seen_at);
+
+
+--
+-- Name: idx_leave_requests_cancelled_status; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_leave_requests_cancelled_status ON public.leave_requests USING btree (status) WHERE ((status)::text = 'cancelled'::text);
+
+
+--
+-- Name: idx_leave_requests_start_date; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_leave_requests_start_date ON public.leave_requests USING btree (start_date);
+
+
+--
+-- Name: idx_leave_requests_status; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_leave_requests_status ON public.leave_requests USING btree (status);
+
+
+--
+-- Name: idx_leave_requests_user_id; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_leave_requests_user_id ON public.leave_requests USING btree (user_id);
+
+
+--
+-- Name: idx_notifications_created_at; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_notifications_created_at ON public.notifications USING btree (created_at);
+
+
+--
+-- Name: idx_notifications_is_read; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_notifications_is_read ON public.notifications USING btree (is_read);
+
+
+--
+-- Name: idx_notifications_type; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_notifications_type ON public.notifications USING btree (type);
+
+
+--
+-- Name: idx_notifications_user_id; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_notifications_user_id ON public.notifications USING btree (user_id);
+
+
+--
+-- Name: idx_notifications_user_unread; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_notifications_user_unread ON public.notifications USING btree (user_id, is_read) WHERE (is_read = false);
+
+
+--
+-- Name: idx_payroll_records_period_id; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_payroll_records_period_id ON public.payroll_records USING btree (payroll_period_id);
+
+
+--
+-- Name: idx_payroll_records_status; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_payroll_records_status ON public.payroll_records USING btree (status);
+
+
+--
+-- Name: idx_payroll_records_user_id; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_payroll_records_user_id ON public.payroll_records USING btree (user_id);
+
+
+--
+-- Name: idx_system_logs_created_at; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_system_logs_created_at ON public.system_logs USING btree (created_at);
+
+
+--
+-- Name: idx_system_logs_level; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_system_logs_level ON public.system_logs USING btree (level);
+
+
+--
+-- Name: idx_users_department_id; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_users_department_id ON public.users USING btree (department_id);
+
+
+--
+-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_users_email ON public.users USING btree (email);
+
+
+--
+-- Name: idx_users_employee_id; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_users_employee_id ON public.users USING btree (employee_id);
+
+
+--
+-- Name: idx_users_is_active; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_users_is_active ON public.users USING btree (is_active);
+
+
+--
+-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: -
+--
+
+CREATE INDEX idx_users_role ON public.users USING btree (role);
+
+
+--
+-- Name: benefit_categories update_benefit_categories_updated_at; Type: TRIGGER; Schema: public; Owner: -
+--
+
+CREATE TRIGGER update_benefit_categories_updated_at BEFORE UPDATE ON public.benefit_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
+
+
+--
+-- Name: benefit_types update_benefit_types_updated_at; Type: TRIGGER; Schema: public; Owner: -
+--
+
+CREATE TRIGGER update_benefit_types_updated_at BEFORE UPDATE ON public.benefit_types FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
+
+
+--
+-- Name: deduction_categories update_deduction_categories_updated_at; Type: TRIGGER; Schema: public; Owner: -
+--
+
+CREATE TRIGGER update_deduction_categories_updated_at BEFORE UPDATE ON public.deduction_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
+
+
+--
+-- Name: deduction_types update_deduction_types_updated_at; Type: TRIGGER; Schema: public; Owner: -
+--
+
+CREATE TRIGGER update_deduction_types_updated_at BEFORE UPDATE ON public.deduction_types FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
+
+
+--
+-- Name: departments update_departments_updated_at; Type: TRIGGER; Schema: public; Owner: -
+--
+
+CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
+
+
+--
+-- Name: leave_types update_leave_types_updated_at; Type: TRIGGER; Schema: public; Owner: -
+--
+
+CREATE TRIGGER update_leave_types_updated_at BEFORE UPDATE ON public.leave_types FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
+
+
+--
+-- Name: users update_users_updated_at; Type: TRIGGER; Schema: public; Owner: -
+--
+
+CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
+
+
+--
+-- Name: attendance_records attendance_records_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.attendance_records
+    ADD CONSTRAINT attendance_records_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: audit_logs audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.audit_logs
+    ADD CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: benefit_types benefit_types_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.benefit_types
+    ADD CONSTRAINT benefit_types_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.benefit_categories(id) ON DELETE CASCADE;
+
+
+--
+-- Name: benefit_types benefit_types_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.benefit_types
+    ADD CONSTRAINT benefit_types_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: deduction_payments deduction_payments_employee_deduction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.deduction_payments
+    ADD CONSTRAINT deduction_payments_employee_deduction_id_fkey FOREIGN KEY (employee_deduction_id) REFERENCES public.employee_deductions(id) ON DELETE CASCADE;
+
+
+--
+-- Name: deduction_types deduction_types_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.deduction_types
+    ADD CONSTRAINT deduction_types_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.deduction_categories(id) ON DELETE CASCADE;
+
+
+--
+-- Name: deduction_types deduction_types_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.deduction_types
+    ADD CONSTRAINT deduction_types_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: employee_benefits employee_benefits_assigned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_benefits
+    ADD CONSTRAINT employee_benefits_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: employee_benefits employee_benefits_benefit_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_benefits
+    ADD CONSTRAINT employee_benefits_benefit_type_id_fkey FOREIGN KEY (benefit_type_id) REFERENCES public.benefit_types(id) ON DELETE CASCADE;
+
+
+--
+-- Name: employee_benefits employee_benefits_removed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_benefits
+    ADD CONSTRAINT employee_benefits_removed_by_fkey FOREIGN KEY (removed_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: employee_benefits employee_benefits_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_benefits
+    ADD CONSTRAINT employee_benefits_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: employee_deductions employee_deductions_assigned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_deductions
+    ADD CONSTRAINT employee_deductions_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: employee_deductions employee_deductions_deduction_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_deductions
+    ADD CONSTRAINT employee_deductions_deduction_type_id_fkey FOREIGN KEY (deduction_type_id) REFERENCES public.deduction_types(id) ON DELETE CASCADE;
+
+
+--
+-- Name: employee_deductions employee_deductions_removed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_deductions
+    ADD CONSTRAINT employee_deductions_removed_by_fkey FOREIGN KEY (removed_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: employee_deductions employee_deductions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_deductions
+    ADD CONSTRAINT employee_deductions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: employee_leave_balances employee_leave_balances_leave_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_leave_balances
+    ADD CONSTRAINT employee_leave_balances_leave_type_id_fkey FOREIGN KEY (leave_type_id) REFERENCES public.leave_types(id) ON DELETE CASCADE;
+
+
+--
+-- Name: employee_leave_balances employee_leave_balances_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_leave_balances
+    ADD CONSTRAINT employee_leave_balances_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: employee_leave_balances fk_employee_leave_balances_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_leave_balances
+    ADD CONSTRAINT fk_employee_leave_balances_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: employee_leave_balances fk_employee_leave_balances_reactivated_by; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.employee_leave_balances
+    ADD CONSTRAINT fk_employee_leave_balances_reactivated_by FOREIGN KEY (reactivated_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: leave_requests fk_leave_requests_cancelled_by; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.leave_requests
+    ADD CONSTRAINT fk_leave_requests_cancelled_by FOREIGN KEY (cancelled_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: id_cards id_cards_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.id_cards
+    ADD CONSTRAINT id_cards_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: id_cards id_cards_generated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.id_cards
+    ADD CONSTRAINT id_cards_generated_by_fkey FOREIGN KEY (generated_by) REFERENCES public.users(id);
+
+
+--
+-- Name: leave_requests leave_requests_department_head_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.leave_requests
+    ADD CONSTRAINT leave_requests_department_head_approved_by_fkey FOREIGN KEY (department_head_approved_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: leave_requests leave_requests_hr_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.leave_requests
+    ADD CONSTRAINT leave_requests_hr_approved_by_fkey FOREIGN KEY (hr_approved_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: leave_requests leave_requests_leave_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.leave_requests
+    ADD CONSTRAINT leave_requests_leave_type_id_fkey FOREIGN KEY (leave_type_id) REFERENCES public.leave_types(id) ON DELETE CASCADE;
+
+
+--
+-- Name: leave_requests leave_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.leave_requests
+    ADD CONSTRAINT leave_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.notifications
+    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: overtime_requests overtime_requests_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.overtime_requests
+    ADD CONSTRAINT overtime_requests_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: overtime_requests overtime_requests_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.overtime_requests
+    ADD CONSTRAINT overtime_requests_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: overtime_requests overtime_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.overtime_requests
+    ADD CONSTRAINT overtime_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: payroll_benefits payroll_benefits_benefit_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_benefits
+    ADD CONSTRAINT payroll_benefits_benefit_type_id_fkey FOREIGN KEY (benefit_type_id) REFERENCES public.benefit_types(id) ON DELETE CASCADE;
+
+
+--
+-- Name: payroll_benefits payroll_benefits_payroll_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_benefits
+    ADD CONSTRAINT payroll_benefits_payroll_record_id_fkey FOREIGN KEY (payroll_record_id) REFERENCES public.payroll_records(id) ON DELETE CASCADE;
+
+
+--
+-- Name: payroll_deductions payroll_deductions_deduction_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_deductions
+    ADD CONSTRAINT payroll_deductions_deduction_type_id_fkey FOREIGN KEY (deduction_type_id) REFERENCES public.deduction_types(id) ON DELETE CASCADE;
+
+
+--
+-- Name: payroll_deductions payroll_deductions_payroll_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_deductions
+    ADD CONSTRAINT payroll_deductions_payroll_record_id_fkey FOREIGN KEY (payroll_record_id) REFERENCES public.payroll_records(id) ON DELETE CASCADE;
+
+
+--
+-- Name: payroll_history payroll_history_payroll_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_history
+    ADD CONSTRAINT payroll_history_payroll_period_id_fkey FOREIGN KEY (payroll_period_id) REFERENCES public.payroll_periods(id) ON DELETE CASCADE;
+
+
+--
+-- Name: payroll_history payroll_history_performed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_history
+    ADD CONSTRAINT payroll_history_performed_by_fkey FOREIGN KEY (performed_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: payroll_periods payroll_periods_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_periods
+    ADD CONSTRAINT payroll_periods_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: payroll_records payroll_records_department_head_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_records
+    ADD CONSTRAINT payroll_records_department_head_id_fkey FOREIGN KEY (department_head_id) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: payroll_records payroll_records_payroll_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_records
+    ADD CONSTRAINT payroll_records_payroll_period_id_fkey FOREIGN KEY (payroll_period_id) REFERENCES public.payroll_periods(id) ON DELETE CASCADE;
+
+
+--
+-- Name: payroll_records payroll_records_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.payroll_records
+    ADD CONSTRAINT payroll_records_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: time_correction_requests time_correction_requests_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.time_correction_requests
+    ADD CONSTRAINT time_correction_requests_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL;
+
+
+--
+-- Name: time_correction_requests time_correction_requests_attendance_record_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.time_correction_requests
+    ADD CONSTRAINT time_correction_requests_attendance_record_id_fkey FOREIGN KEY (attendance_record_id) REFERENCES public.attendance_records(id) ON DELETE CASCADE;
+
+
+--
+-- Name: time_correction_requests time_correction_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.time_correction_requests
+    ADD CONSTRAINT time_correction_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
+
+
+--
+-- Name: users users_department_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
+--
+
+ALTER TABLE ONLY public.users
+    ADD CONSTRAINT users_department_id_fkey FOREIGN KEY (department_id) REFERENCES public.departments(id);
+
+
+--
+-- PostgreSQL database dump complete
+--
+
+\unrestrict M2afX67hs6H3Tw6Dss1om9OUh79SBUf1CzeqpezS1p57ZN2QldpJMoigpGPvOFe
+