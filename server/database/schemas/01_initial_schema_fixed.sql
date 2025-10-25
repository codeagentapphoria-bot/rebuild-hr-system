-- ===========================================
-- HR Management System - Initial Database Schema (FIXED ORDER)
-- ===========================================
-- Created: 2025-01-15
-- Version: 1.1.0
-- Description: Complete database schema for HR Management System
-- 
-- This schema creates all tables, indexes, constraints, and initial data
-- for the HR Management System in the correct dependency order.
-- ===========================================

-- Enable UUID extension for generating unique identifiers
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===========================================
-- 1. CREATE CORE TABLES (NO DEPENDENCIES)
-- ===========================================

-- Departments table (independent)
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Leave types table (independent)
CREATE TABLE IF NOT EXISTS leave_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_unlimited BOOLEAN DEFAULT FALSE,
    default_days_per_year INTEGER DEFAULT 0,
    requires_approval BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Benefit categories table (independent)
CREATE TABLE IF NOT EXISTS benefit_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Deduction categories table (independent)
CREATE TABLE IF NOT EXISTS deduction_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===========================================
-- 2. CREATE USER-RELATED TABLES
-- ===========================================

-- Users table (depends on departments)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    employee_id VARCHAR(20) UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    position VARCHAR(100),
    hire_date DATE NOT NULL,
    salary DECIMAL(10,2),
    role VARCHAR(20) NOT NULL CHECK (role IN ('hr', 'department_head', 'employee')),
    department_id INTEGER,
    manager_id INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ID cards table (depends on users)
CREATE TABLE IF NOT EXISTS id_cards (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    card_number VARCHAR(50) UNIQUE,
    qr_code_data TEXT,
    issued_date DATE DEFAULT CURRENT_DATE,
    expiry_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================================
-- 3. CREATE ATTENDANCE TABLES
-- ===========================================

-- Attendance records table (depends on users)
CREATE TABLE IF NOT EXISTS attendance_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    date DATE NOT NULL,
    morning_in TIME,
    morning_out TIME,
    afternoon_in TIME,
    afternoon_out TIME,
    total_hours DECIMAL(4,2) DEFAULT 0,
    late_deduction_hours DECIMAL(4,2) DEFAULT 0,
    overtime_hours DECIMAL(4,2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'present' CHECK (status IN ('present', 'absent', 'late', 'half_day')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(user_id, date)
);

-- Overtime requests table (depends on users)
CREATE TABLE IF NOT EXISTS overtime_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    request_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    hours_requested DECIMAL(4,2) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    approved_by INTEGER,
    approved_at TIMESTAMP,
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Time correction requests table (depends on users)
CREATE TABLE IF NOT EXISTS time_correction_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    attendance_record_id INTEGER NOT NULL,
    correction_type VARCHAR(20) NOT NULL CHECK (correction_type IN ('time_in', 'time_out')),
    old_time TIME NOT NULL,
    new_time TIME NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    approved_by INTEGER,
    approved_at TIMESTAMP,
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (attendance_record_id) REFERENCES attendance_records(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ===========================================
-- 4. CREATE LEAVE MANAGEMENT TABLES
-- ===========================================

-- Employee leave balances table (depends on users and leave_types)
CREATE TABLE IF NOT EXISTS employee_leave_balances (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    leave_type_id INTEGER NOT NULL,
    year INTEGER NOT NULL,
    total_days INTEGER DEFAULT 0,
    used_days INTEGER DEFAULT 0,
    remaining_days INTEGER GENERATED ALWAYS AS (total_days - used_days) STORED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
    UNIQUE(user_id, leave_type_id, year)
);

-- Leave requests table (depends on users, leave_types, and employee_leave_balances)
CREATE TABLE IF NOT EXISTS leave_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    leave_type_id INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days INTEGER NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
    approved_by INTEGER,
    approved_at TIMESTAMP,
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_type_id) REFERENCES leave_types(id) ON DELETE CASCADE,
    FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ===========================================
-- 5. CREATE BENEFITS TABLES
-- ===========================================

-- Benefit types table (depends on benefit_categories)
CREATE TABLE IF NOT EXISTS benefit_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    category_id INTEGER NOT NULL,
    value_type VARCHAR(20) DEFAULT 'fixed' CHECK (value_type IN ('fixed', 'percentage')),
    value DECIMAL(10,2),
    is_taxable BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES benefit_categories(id) ON DELETE CASCADE
);

-- Employee benefits table (depends on users and benefit_types)
CREATE TABLE IF NOT EXISTS employee_benefits (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    benefit_type_id INTEGER NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (benefit_type_id) REFERENCES benefit_types(id) ON DELETE CASCADE
);

-- ===========================================
-- 6. CREATE DEDUCTIONS TABLES
-- ===========================================

-- Deduction types table (depends on deduction_categories)
CREATE TABLE IF NOT EXISTS deduction_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    category_id INTEGER NOT NULL,
    value_type VARCHAR(20) DEFAULT 'fixed' CHECK (value_type IN ('fixed', 'percentage')),
    value DECIMAL(10,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES deduction_categories(id) ON DELETE CASCADE
);

-- Employee deductions table (depends on users and deduction_types)
CREATE TABLE IF NOT EXISTS employee_deductions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    deduction_type_id INTEGER NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (deduction_type_id) REFERENCES deduction_types(id) ON DELETE CASCADE
);

-- Deduction payments table (depends on employee_deductions)
CREATE TABLE IF NOT EXISTS deduction_payments (
    id SERIAL PRIMARY KEY,
    employee_deduction_id INTEGER NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_deduction_id) REFERENCES employee_deductions(id) ON DELETE CASCADE
);

-- ===========================================
-- 7. CREATE PAYROLL TABLES
-- ===========================================

-- Payroll periods table (independent)
CREATE TABLE IF NOT EXISTS payroll_periods (
    id SERIAL PRIMARY KEY,
    period_name VARCHAR(100) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    pay_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'processing', 'approved', 'distributed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(period_name)
);

-- Payroll records table (depends on users and payroll_periods)
CREATE TABLE IF NOT EXISTS payroll_records (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    payroll_period_id INTEGER NOT NULL,
    basic_salary DECIMAL(10,2) NOT NULL,
    total_benefits DECIMAL(10,2) DEFAULT 0,
    total_deductions DECIMAL(10,2) DEFAULT 0,
    gross_salary DECIMAL(10,2) GENERATED ALWAYS AS (basic_salary + total_benefits) STORED,
    net_salary DECIMAL(10,2) GENERATED ALWAYS AS (basic_salary + total_benefits - total_deductions) STORED,
    hours_worked DECIMAL(4,2) DEFAULT 0,
    overtime_hours DECIMAL(4,2) DEFAULT 0,
    overtime_pay DECIMAL(10,2) DEFAULT 0,
    late_deductions DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'distributed')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (payroll_period_id) REFERENCES payroll_periods(id) ON DELETE CASCADE,
    UNIQUE(user_id, payroll_period_id)
);

-- Payroll benefits table (depends on payroll_records and benefit_types)
CREATE TABLE IF NOT EXISTS payroll_benefits (
    id SERIAL PRIMARY KEY,
    payroll_record_id INTEGER NOT NULL,
    benefit_type_id INTEGER NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
    FOREIGN KEY (benefit_type_id) REFERENCES benefit_types(id) ON DELETE CASCADE
);

-- Payroll deductions table (depends on payroll_records and deduction_types)
CREATE TABLE IF NOT EXISTS payroll_deductions (
    id SERIAL PRIMARY KEY,
    payroll_record_id INTEGER NOT NULL,
    deduction_type_id INTEGER NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
    FOREIGN KEY (deduction_type_id) REFERENCES deduction_types(id) ON DELETE CASCADE
);

-- Payroll history table (depends on payroll_records)
CREATE TABLE IF NOT EXISTS payroll_history (
    id SERIAL PRIMARY KEY,
    payroll_record_id INTEGER NOT NULL,
    action VARCHAR(50) NOT NULL,
    performed_by INTEGER NOT NULL,
    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    details JSONB,
    FOREIGN KEY (payroll_record_id) REFERENCES payroll_records(id) ON DELETE CASCADE,
    FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE CASCADE
);

-- ===========================================
-- 8. CREATE AUDIT AND LOGGING TABLES
-- ===========================================

-- Audit logs table (depends on users)
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100),
    record_id INTEGER,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- System logs table (independent)
CREATE TABLE IF NOT EXISTS system_logs (
    id SERIAL PRIMARY KEY,
    level VARCHAR(20) NOT NULL CHECK (level IN ('error', 'warn', 'info', 'debug')),
    message TEXT NOT NULL,
    context JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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

-- Employee summary view
CREATE OR REPLACE VIEW employee_summary AS
SELECT 
    u.id,
    u.employee_id,
    u.email,
    u.first_name,
    u.last_name,
    u.position,
    u.role,
    u.is_active,
    d.name as department_name,
    m.first_name || ' ' || m.last_name as manager_name
FROM users u
LEFT JOIN departments d ON u.department_id = d.id
LEFT JOIN users m ON u.manager_id = m.id
WHERE u.role IN ('department_head', 'employee');

-- Attendance summary view
CREATE OR REPLACE VIEW attendance_summary AS
SELECT 
    u.id as user_id,
    u.employee_id,
    u.first_name || ' ' || u.last_name as employee_name,
    ar.date,
    ar.morning_in,
    ar.morning_out,
    ar.afternoon_in,
    ar.afternoon_out,
    ar.total_hours,
    ar.status
FROM users u
JOIN attendance_records ar ON u.id = ar.user_id
ORDER BY ar.date DESC;

-- Leave balance summary view
CREATE OR REPLACE VIEW leave_balance_summary AS
SELECT 
    u.id as user_id,
    u.employee_id,
    u.first_name || ' ' || u.last_name as employee_name,
    lt.name as leave_type,
    elb.year,
    elb.total_days,
    elb.used_days,
    elb.remaining_days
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
INSERT INTO leave_types (name, description, is_unlimited, default_days_per_year, requires_approval) VALUES
('Sick Leave', 'Medical leave for illness or health issues', false, 10, true),
('Vacation Leave', 'Annual vacation leave', false, 15, true),
('Personal Leave', 'Personal time off', false, 5, true),
('Emergency Leave', 'Emergency situations', true, 0, false)
ON CONFLICT (name) DO NOTHING;

-- Insert default benefit categories
INSERT INTO benefit_categories (name, description) VALUES
('Health Benefits', 'Medical and health-related benefits'),
('Transportation', 'Transportation and travel benefits'),
('Meal Allowance', 'Food and meal benefits'),
('Communication', 'Communication and technology benefits')
ON CONFLICT (name) DO NOTHING;

-- Insert default benefit types
INSERT INTO benefit_types (name, description, category_id, value_type, value, is_taxable) VALUES
('Health Insurance', 'Company health insurance coverage', 1, 'fixed', 500.00, false),
('Transportation Allowance', 'Monthly transportation allowance', 2, 'fixed', 200.00, true),
('Meal Allowance', 'Daily meal allowance', 3, 'fixed', 50.00, true),
('Phone Allowance', 'Monthly phone and internet allowance', 4, 'fixed', 100.00, true)
ON CONFLICT DO NOTHING;

-- Insert default deduction categories
INSERT INTO deduction_categories (name, description) VALUES
('Tax Deductions', 'Government tax deductions'),
('Loan Deductions', 'Employee loan deductions'),
('Insurance Deductions', 'Insurance premium deductions'),
('Other Deductions', 'Other miscellaneous deductions')
ON CONFLICT (name) DO NOTHING;

-- Insert default deduction types
INSERT INTO deduction_types (name, description, category_id, value_type, value) VALUES
('Income Tax', 'Government income tax', 1, 'percentage', 10.00),
('SSS Contribution', 'Social Security System contribution', 1, 'percentage', 5.00),
('PhilHealth', 'Philippine Health Insurance contribution', 1, 'percentage', 2.50),
('Pag-IBIG', 'Home Development Mutual Fund contribution', 1, 'percentage', 2.00)
ON CONFLICT DO NOTHING;

-- ===========================================
-- 13. UPDATE SCHEMA VERSION
-- ===========================================

-- Insert schema version record
INSERT INTO schema_versions (version, description) VALUES ('1.1.0', 'Initial database schema with all tables, indexes, and initial data')
ON CONFLICT (version) DO UPDATE SET 
    description = EXCLUDED.description,
    applied_at = CURRENT_TIMESTAMP;

-- ===========================================
-- SCHEMA CREATION COMPLETE
-- ===========================================

-- Display summary
SELECT 'HR Management System Database Schema Created Successfully!' as status;
SELECT 'Total tables created: ' || COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
SELECT 'Total views created: ' || COUNT(*) as view_count FROM information_schema.views WHERE table_schema = 'public';
SELECT 'Total indexes created: ' || COUNT(*) as index_count FROM pg_indexes WHERE schemaname = 'public';
