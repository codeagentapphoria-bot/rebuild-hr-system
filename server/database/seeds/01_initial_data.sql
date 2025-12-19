-- ===========================================
-- HR Management System - Initial Seed Data
-- ===========================================
-- This file contains initial data for the HR Management System
-- Created: 2025-01-15
-- Version: 1.0.0

-- ===========================================
-- DEPARTMENTS SEED DATA
-- ===========================================

-- Insert initial departments
INSERT INTO departments (name, description) VALUES
('Human Resources', 'Human Resources and Administration Department'),
('Information Technology', 'Information Technology and Systems Department'),
('Finance', 'Finance and Accounting Department'),
('Operations', 'Operations and Production Department'),
('Marketing', 'Marketing and Sales Department'),
('Customer Service', 'Customer Service and Support Department');

-- ===========================================
-- USERS SEED DATA
-- ===========================================

-- Insert HR Admin user (password: admin123)
INSERT INTO users (
    email, 
    password_hash, 
    full_name, 
    role, 
    is_active, 
    email_verified
) VALUES (
    'hr@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'HR Administrator',
    'hr',
    true,
    true
);

-- Insert Department Head users
INSERT INTO users (
    email, 
    password_hash, 
    full_name, 
    position,
    role, 
    department_id,
    is_active, 
    email_verified
) VALUES 
(
    'it.head@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'John Smith',
    'IT Manager',
    'department_head',
    (SELECT id FROM departments WHERE name = 'Information Technology'),
    true,
    true
),
(
    'finance.head@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'Jane Doe',
    'Finance Manager',
    'department_head',
    (SELECT id FROM departments WHERE name = 'Finance'),
    true,
    true
),
(
    'operations.head@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'Mike Johnson',
    'Operations Manager',
    'department_head',
    (SELECT id FROM departments WHERE name = 'Operations'),
    true,
    true
);

-- Insert Employee users
INSERT INTO users (
    email, 
    password_hash, 
    full_name, 
    position,
    role, 
    department_id,
    employee_id,
    monthly_salary,
    is_active, 
    email_verified
) VALUES 
-- IT Department Employees
(
    'developer1@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'Alice Johnson',
    'Senior Software Developer',
    'employee',
    (SELECT id FROM departments WHERE name = 'Information Technology'),
    'EMP-2025-0000001',
    50000.00,
    true,
    true
),
(
    'developer2@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'Bob Wilson',
    'Software Developer',
    'employee',
    (SELECT id FROM departments WHERE name = 'Information Technology'),
    'EMP-2025-0000002',
    45000.00,
    true,
    true
),
(
    'designer1@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'Carol Brown',
    'UI/UX Designer',
    'employee',
    (SELECT id FROM departments WHERE name = 'Information Technology'),
    'EMP-2025-0000003',
    40000.00,
    true,
    true
),
-- Finance Department Employees
(
    'accountant1@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'David Lee',
    'Senior Accountant',
    'employee',
    (SELECT id FROM departments WHERE name = 'Finance'),
    'EMP-2025-0000004',
    42000.00,
    true,
    true
),
(
    'accountant2@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'Eva Martinez',
    'Accountant',
    'employee',
    (SELECT id FROM departments WHERE name = 'Finance'),
    'EMP-2025-0000005',
    38000.00,
    true,
    true
),
-- Operations Department Employees
(
    'operator1@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'Frank Garcia',
    'Operations Specialist',
    'employee',
    (SELECT id FROM departments WHERE name = 'Operations'),
    'EMP-2025-0000006',
    35000.00,
    true,
    true
),
(
    'operator2@company.com',
    '$2b$12$75IkvGnLA4gVeYCYyTxEiu61/1BzDl4w2RgVkZVo4e1poX9UDt8hW', -- admin123
    'Grace Taylor',
    'Operations Coordinator',
    'employee',
    (SELECT id FROM departments WHERE name = 'Operations'),
    'EMP-2025-0000007',
    32000.00,
    true,
    true
);

-- Department heads are assigned through the users table with department_id foreign key
-- No need to update departments table as it doesn't have department_head_id column

-- ===========================================
-- LEAVE TYPES SEED DATA
-- ===========================================

-- Insert initial leave types
INSERT INTO leave_types (
    name, 
    description, 
    is_unlimited, 
    default_days, 
    is_gender_specific, 
    applicable_gender,
    created_by
) VALUES 
(
    'Vacation Leave',
    'Annual vacation leave for rest and recreation',
    false,
    15,
    false,
    NULL,
    (SELECT id FROM users WHERE role = 'hr' LIMIT 1)
),
(
    'Sick Leave',
    'Leave for medical appointments and illness',
    true,
    0,
    false,
    NULL,
    (SELECT id FROM users WHERE role = 'hr' LIMIT 1)
),
(
    'Emergency Leave',
    'Leave for urgent personal matters',
    false,
    5,
    false,
    NULL,
    (SELECT id FROM users WHERE role = 'hr' LIMIT 1)
),
(
    'Maternity Leave',
    'Leave for expecting and new mothers',
    false,
    105,
    true,
    'female',
    (SELECT id FROM users WHERE role = 'hr' LIMIT 1)
),
(
    'Paternity Leave',
    'Leave for new fathers',
    false,
    7,
    true,
    'male',
    (SELECT id FROM users WHERE role = 'hr' LIMIT 1)
),
(
    'Bereavement Leave',
    'Leave for death of family members',
    false,
    3,
    false,
    NULL,
    (SELECT id FROM users WHERE role = 'hr' LIMIT 1)
),
(
    'Study Leave',
    'Leave for educational purposes',
    false,
    5,
    false,
    NULL,
    (SELECT id FROM users WHERE role = 'hr' LIMIT 1)
);

-- ===========================================
-- LEAVE BALANCES SEED DATA
-- ===========================================

-- Create leave balances for all employees for 2025
INSERT INTO employee_leave_balances (user_id, leave_type_id, year, remaining_days, is_unlimited)
SELECT 
    u.id as user_id,
    lt.id as leave_type_id,
    2025 as year,
    CASE 
        WHEN lt.name = 'Vacation Leave' THEN 15
        WHEN lt.name = 'Sick Leave' THEN 0
        WHEN lt.name = 'Emergency Leave' THEN 5
        WHEN lt.name = 'Maternity Leave' THEN 105
        WHEN lt.name = 'Paternity Leave' THEN 7
        WHEN lt.name = 'Bereavement Leave' THEN 3
        WHEN lt.name = 'Study Leave' THEN 5
        ELSE 0
    END as remaining_days,
    CASE 
        WHEN lt.name = 'Sick Leave' THEN true
        ELSE false
    END as is_unlimited
FROM users u
CROSS JOIN leave_types lt
WHERE u.role = 'employee' AND u.is_active = true;

-- ===========================================
-- EMPLOYEE BENEFITS SEED DATA
-- ===========================================

-- Assign default benefits to all employees
INSERT INTO employee_benefits (user_id, benefit_type_id, is_active, assigned_by)
SELECT 
    u.id as user_id,
    bt.id as benefit_type_id,
    true as is_active,
    (SELECT id FROM users WHERE role = 'hr' LIMIT 1) as assigned_by
FROM users u
CROSS JOIN benefit_types bt
WHERE u.role = 'employee' AND u.is_active = true
AND bt.is_active = true;

-- ===========================================
-- EMPLOYEE DEDUCTIONS SEED DATA
-- ===========================================

-- Note: Deductions are assigned individually by HR when employees avail loans
-- No automatic deduction assignments as per documentation

-- ===========================================
-- SAMPLE ATTENDANCE RECORDS
-- ===========================================

-- Insert sample attendance records for January 2025
INSERT INTO attendance_records (
    user_id, 
    date, 
    morning_login_time, 
    morning_logout_time, 
    morning_hours_worked, 
    afternoon_login_time, 
    afternoon_logout_time, 
    afternoon_hours_worked, 
    total_hours_worked, 
    status
)
SELECT 
    u.id as user_id,
    '2025-01-15'::date as date,
    '08:00:00'::time as morning_login_time,
    '12:00:00'::time as morning_logout_time,
    4.0 as morning_hours_worked,
    '13:00:00'::time as afternoon_login_time,
    '17:00:00'::time as afternoon_logout_time,
    4.0 as afternoon_hours_worked,
    8.0 as total_hours_worked,
    'present' as status
FROM users u
WHERE u.role = 'employee' AND u.is_active = true;

-- Insert sample attendance records for January 16, 2025
INSERT INTO attendance_records (
    user_id, 
    date, 
    morning_login_time, 
    morning_logout_time, 
    morning_hours_worked, 
    afternoon_login_time, 
    afternoon_logout_time, 
    afternoon_hours_worked, 
    total_hours_worked, 
    status
)
SELECT 
    u.id as user_id,
    '2025-01-16'::date as date,
    '08:15:00'::time as morning_login_time,
    '12:00:00'::time as morning_logout_time,
    3.0 as morning_hours_worked,
    '13:00:00'::time as afternoon_login_time,
    '17:00:00'::time as afternoon_logout_time,
    4.0 as afternoon_hours_worked,
    7.0 as total_hours_worked,
    'late' as status
FROM users u
WHERE u.role = 'employee' AND u.is_active = true;

-- ===========================================
-- SAMPLE LEAVE REQUESTS
-- ===========================================

-- Insert sample leave requests
INSERT INTO leave_requests (
    user_id,
    leave_type_id,
    start_date,
    end_date,
    total_days,
    reason,
    status,
    department_head_approved_by,
    department_head_approved_at,
    hr_approved_by,
    hr_approved_at
)
VALUES 
(
    (SELECT id FROM users WHERE email = 'developer1@company.com'),
    (SELECT id FROM leave_types WHERE name = 'Vacation Leave'),
    CURRENT_DATE - INTERVAL '5 days',
    CURRENT_DATE - INTERVAL '3 days',
    3,
    'Family vacation',
    'approved_hr',
    (SELECT id FROM users WHERE email = 'it.head@company.com'),
    CURRENT_TIMESTAMP,
    (SELECT id FROM users WHERE email = 'hr@company.com'),
    CURRENT_TIMESTAMP
),
(
    (SELECT id FROM users WHERE email = 'accountant1@company.com'),
    (SELECT id FROM leave_types WHERE name = 'Sick Leave'),
    CURRENT_DATE - INTERVAL '2 days',
    CURRENT_DATE - INTERVAL '2 days',
    1,
    'Medical appointment',
    'approved_hr',
    (SELECT id FROM users WHERE email = 'finance.head@company.com'),
    CURRENT_TIMESTAMP,
    (SELECT id FROM users WHERE email = 'hr@company.com'),
    CURRENT_TIMESTAMP
);

-- ===========================================
-- SAMPLE OVERTIME REQUESTS
-- ===========================================

-- Insert sample overtime requests
INSERT INTO overtime_requests (
    user_id,
    date,
    requested_hours,
    approved_hours,
    reason,
    start_time,
    end_time,
    status,
    requested_by,
    approved_by,
    approved_at
)
VALUES 
(
    (SELECT id FROM users WHERE email = 'developer1@company.com'),
    '2025-01-15'::date,
    2.0,
    2.0,
    'Project deadline',
    '17:30:00'::time,
    '19:30:00'::time,
    'approved',
    (SELECT id FROM users WHERE email = 'developer1@company.com'),
    (SELECT id FROM users WHERE email = 'it.head@company.com'),
    CURRENT_TIMESTAMP
),
(
    (SELECT id FROM users WHERE email = 'developer2@company.com'),
    '2025-01-16'::date,
    3.0,
    3.0,
    'Bug fixes',
    '17:00:00'::time,
    '20:00:00'::time,
    'approved',
    (SELECT id FROM users WHERE email = 'developer2@company.com'),
    (SELECT id FROM users WHERE email = 'it.head@company.com'),
    CURRENT_TIMESTAMP
);

-- ===========================================
-- SAMPLE PAYROLL PERIOD
-- ===========================================

-- Insert sample payroll period for January 2025
INSERT INTO payroll_periods (
    period_name,
    start_date,
    end_date,
    total_working_days,
    total_working_hours,
    status,
    generated_at,
    created_by
)
VALUES (
    'January 2025',
    '2025-01-01'::date,
    '2025-01-31'::date,
    23,
    184.0,
    'draft',
    NULL,
    (SELECT id FROM users WHERE role = 'hr' LIMIT 1)
);

-- ===========================================
-- VERIFICATION QUERIES
-- ===========================================

-- Verify data insertion
SELECT 'Departments' as table_name, COUNT(*) as count FROM departments
UNION ALL
SELECT 'Users', COUNT(*) FROM users
UNION ALL
SELECT 'Leave Types', COUNT(*) FROM leave_types
UNION ALL
SELECT 'Benefit Types', COUNT(*) FROM benefit_types
UNION ALL
SELECT 'Deduction Types', COUNT(*) FROM deduction_types
UNION ALL
SELECT 'Employee Leave Balances', COUNT(*) FROM employee_leave_balances
UNION ALL
SELECT 'Employee Benefits', COUNT(*) FROM employee_benefits
UNION ALL
SELECT 'Attendance Records', COUNT(*) FROM attendance_records
UNION ALL
SELECT 'Leave Requests', COUNT(*) FROM leave_requests
UNION ALL
SELECT 'Overtime Requests', COUNT(*) FROM overtime_requests
UNION ALL
SELECT 'Payroll Periods', COUNT(*) FROM payroll_periods;

-- ===========================================
-- COMMENTS
-- ===========================================

-- Add comments to seed data
COMMENT ON TABLE departments IS 'Organizational departments with department head assignments';
COMMENT ON TABLE users IS 'System users including HR, Department Heads, and Employees';
COMMENT ON TABLE employee_leave_balances IS 'Employee leave balances for each leave type per year';
COMMENT ON TABLE employee_benefits IS 'Individual employee benefit assignments';

-- ===========================================
-- SEED DATA COMPLETION
-- ===========================================

-- Update schema version to reflect seed data
INSERT INTO schema_versions (version, description) VALUES 
('1.0.1', 'Initial seed data for HR Management System with sample users, departments, and configurations');
