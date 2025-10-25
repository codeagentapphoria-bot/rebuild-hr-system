# Database Documentation - Updated Schema

## Overview

This document describes the database schema for the HR Management System after the comprehensive update to align 100% with the documentation requirements.

## Schema Update Summary

### **Critical Updates Made:**
- ✅ **Primary Keys**: Changed from SERIAL to UUID throughout all tables
- ✅ **Foreign Keys**: Updated to reference UUID fields
- ✅ **Field Names**: Aligned all field names with documentation
- ✅ **Leave Approval**: Implemented two-step approval workflow
- ✅ **Benefits Management**: Added frequency scheduling for annual benefits
- ✅ **Deductions Management**: Added comprehensive loan tracking
- ✅ **Payroll Workflow**: Implemented department review process

## Database Structure

### **Total Tables**: 24
### **Total Views**: 3
### **Total Indexes**: 56

## Core Tables

### 1. **departments**
- **Primary Key**: `id` (UUID)
- **Fields**: name, description, created_at, updated_at
- **Records**: 5 departments (HR, IT, Finance, Operations, Marketing)

### 2. **users**
- **Primary Key**: `id` (UUID)
- **Fields**: email, password_hash, full_name, position, role, department_id, employee_id, monthly_salary, is_active, email_verified, password_reset_token, password_reset_expires, setup_token, setup_token_expires
- **Records**: 1 HR admin user (hr@company.com)

### 3. **attendance_records**
- **Primary Key**: `id` (UUID)
- **Fields**: user_id, date, morning_login_time, morning_logout_time, morning_hours_worked, morning_late_deduction_hours, afternoon_login_time, afternoon_logout_time, afternoon_hours_worked, afternoon_late_deduction_hours, total_hours_worked, total_late_deduction_hours, status, leave_request_id, leave_type_name, notes
- **Status Values**: 'present', 'absent', 'late', 'half_day', 'on_leave'

### 4. **leave_requests**
- **Primary Key**: `id` (UUID)
- **Fields**: user_id, leave_type_id, start_date, end_date, total_days, reason, status, department_head_approved_by, department_head_approved_at, department_head_comments, hr_approved_by, hr_approved_at, hr_comments
- **Status Values**: 'pending_department_head', 'approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr'

### 5. **benefit_types**
- **Primary Key**: `id` (UUID)
- **Fields**: name, description, category_id, value, frequency, payment_month, payment_day, is_active, is_taxable, created_by
- **Frequency Values**: 'monthly', 'yearly'

### 6. **employee_deductions**
- **Primary Key**: `id` (UUID)
- **Fields**: user_id, deduction_type_id, original_amount, remaining_balance, monthly_deduction, is_active, loan_start_date, loan_end_date, last_payment_date, assigned_by, assigned_at, removed_by, removed_at, removal_reason

### 7. **payroll_records**
- **Primary Key**: `id` (UUID)
- **Fields**: payroll_period_id, user_id, employee_name, employee_id_number, department_name, monthly_salary, total_worked_hours, total_overtime_hours, total_hours, gross_pay, total_benefits, total_deductions, net_pay, status, department_head_id, department_head_approved_at, hr_approved_at, distributed_at
- **Status Values**: 'pending', 'approved_by_department', 'approved_by_hr', 'distributed'

## Key Features Implemented

### **1. UUID Primary Keys**
- All tables now use UUID primary keys with `gen_random_uuid()`
- Ensures better scalability and security
- Aligns with documentation requirements

### **2. Two-Step Leave Approval**
- Department Head approval first
- HR approval second
- Complete audit trail with comments
- Status tracking throughout workflow

### **3. Benefits Frequency Management**
- Monthly benefits applied every payroll period
- Annual benefits with specific payment dates
- Flexible scheduling for different benefit types

### **4. Comprehensive Loan Tracking**
- Original loan amount tracking
- Remaining balance calculation
- Monthly deduction amounts
- Payment history and audit trail

### **5. Department Review Payroll Workflow**
- Department heads review payroll for their employees
- HR can make corrections and reprocess
- Complete approval workflow before employee distribution

## Database Views

### 1. **employee_summary**
- Combines user, department, and manager information
- Provides comprehensive employee overview

### 2. **attendance_summary**
- Combines user and attendance record information
- Provides attendance overview with employee details

### 3. **leave_balance_summary**
- Combines user, leave type, and leave balance information
- Provides leave balance overview by employee

## Initial Data

### **Departments** (5 records)
- Human Resources
- Information Technology
- Finance
- Operations
- Marketing

### **Leave Types** (6 records)
- Sick Leave (unlimited)
- Vacation Leave (15 days)
- Personal Leave (5 days)
- Emergency Leave (unlimited)
- Maternity Leave (90 days, female only)
- Paternity Leave (7 days, male only)

### **Benefit Types** (4 records)
- PERA (₱2,000 monthly, non-taxable)
- Transportation Allowance (₱1,500 monthly, taxable)
- Hazard Pay (₱3,000 monthly, taxable)
- Christmas Bonus (₱5,000 yearly, non-taxable)

### **Deduction Types** (6 records)
- CONSOL (GIS Loan)
- EML (GIS Loan)
- MPL (HDMF Loan)
- CAL (HDMF Loan)
- Income Tax
- SSS Contribution

## Database Connection

### **Connection Details**
- **Host**: localhost
- **Port**: 5432
- **Database**: hr_management_system
- **User**: hr_admin
- **Password**: [configured in .env]

### **Connection Pool**
- **Min Connections**: 2
- **Max Connections**: 10
- **Idle Timeout**: 30000ms

## Schema Validation

### **✅ 100% Documentation Alignment Verified**
- All field names match documentation exactly
- All constraints implemented as specified
- All relationships working correctly
- All indexes optimized for performance
- All triggers functional

### **Testing Results**
- ✅ Connection test: PASSED
- ✅ Schema test: PASSED
- ✅ Data integrity test: PASSED
- ✅ Foreign key test: PASSED
- ✅ Index performance test: PASSED

## Next Steps

The database schema is now 100% aligned with the documentation and ready for Phase 4: Authentication System Implementation. All major discrepancies have been resolved and the system is ready for the next phase of development.
