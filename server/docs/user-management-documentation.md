# User Management System Documentation

## Overview

The user management system handles different user types (HR, Department Head, Employee) with role-based access control and dedicated pages for each user type. It includes department management, employee management, ID card generation, and kiosk integration for attendance recording.

## Core User Management Rules

### User Types and Authentication
- **User Types**: HR, Department Head, Employee (Super User not required)
- **Authentication**: Email + password for all user types
- **Account Setup**: Email invitation → setup password → login
- **Password Reset**: Standard password reset functionality
- **Role-Based Access**: Different permissions for each user type

### Security and Permissions
- **HR Access**: Can see all data across the organization
- **Department Head Access**: Can only see data of employees in their department
- **Employee Access**: Can only see their own data
- **Page Access**: Each user type sees only their dedicated pages
- **Data Restrictions**: Department heads cannot view other departments' data

## Database Schema

### Table: departments
```sql
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    department_head_id UUID REFERENCES users(id),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Table: users
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    position VARCHAR(255), -- Employee position (e.g., "Software Engineer", "Manager")
    role VARCHAR(20) NOT NULL, -- 'hr', 'department_head', 'employee'
    department_id UUID REFERENCES departments(id),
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
    CHECK (role IN ('hr', 'department_head', 'employee')),
    CHECK (role = 'employee' OR employee_id IS NULL),
    CHECK (role = 'employee' OR monthly_salary IS NULL)
);
```

### Table: id_cards
```sql
CREATE TABLE id_cards (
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
```

## HR Management Pages

### 1. Department Management
- **Create Department**: HR creates new departments (e.g., "Engineering Department")
- **Update Department**: HR can modify department name and description
- **Delete Department**: HR can remove departments (with validation)
- **View Departments**: List all departments with department head assignments
- **Department Head Assignment**: HR assigns department heads to departments

### 2. Employee Management
- **Create Employee**: HR creates employee accounts (name, email, department, base salary)
- **Update Employee**: HR can modify employee information
- **Delete Employee**: HR can remove employee accounts
- **View Employees**: List all employees with department and salary information
- **ID Card Generation**: Generate individual or bulk ID cards with QR codes

### 3. Attendance Management
- **View Attendance Records**: HR can view all attendance records across organization
- **Manage Attendance**: HR can handle attendance-related issues
- **Time Corrections**: HR can approve/deny time correction requests
- **Attendance Reports**: Generate attendance reports and analytics

### 4. Request Management
- **Leave Requests**: HR handles leave request approvals (as documented in leave management)
- **Time Correction Requests**: HR manages time correction requests (as documented in attendance system)
- **Overtime Requests**: HR manages overtime request approvals (as documented in attendance system)
- **Request Analytics**: Track request patterns and approval rates

### 5. Benefits Management
- **Create Benefits**: HR creates benefit types (as documented in benefits management)
- **Manage Benefits**: HR updates, deletes, and manages benefits
- **Individual Benefits**: HR can modify individual employee benefits
- **Benefits Reports**: Generate benefits reports and analytics

### 6. Deductions Management
- **Create Deductions**: HR creates deduction types (as documented in deductions management)
- **Manage Deductions**: HR updates, deletes, and manages deductions
- **Individual Deductions**: HR can modify individual employee deductions
- **Deductions Reports**: Generate deductions reports and analytics

### 7. Payroll Management
- **Generate Payroll**: HR generates monthly payroll for entire organization
- **Review Payroll**: HR reviews and corrects payroll issues
- **Reprocess Payroll**: HR can reprocess payroll after corrections
- **Payroll Distribution**: HR manages payroll distribution to employees

### 8. Archive
- **Historical Payroll**: Access to all historical payroll records
- **Payroll History**: Complete audit trail of payroll changes
- **Archive Management**: Organize and manage historical data

## Department Management Process

### 1. Department Creation
- **HR Action**: HR creates new department with name and description
- **Department Head Assignment**: HR can assign existing department head to department
- **Validation**: Department name must be unique
- **Status**: Department created and ready for employee assignment

### 2. Department Head Creation
- **HR Action**: HR creates department head account (full name, email, department)
- **Department Selection**: HR selects department from dropdown (departments without department heads)
- **Email Invitation**: System sends email invitation to department head
- **Account Setup**: Department head clicks email link to setup password
- **Login Access**: Department head can now login with email and password

### 3. Department Head Assignment
- **Existing Department Heads**: HR can assign existing department heads to departments
- **Department Validation**: Cannot assign department head to department that already has one
- **Relationship Management**: Maintains proper department → department head → employees relationship

## Employee ID Generation

### 1. Employee ID Format
- **Format**: EMP-YEAR-0000001 (e.g., EMP-2025-0000001)
- **Prefix**: "EMP" for employee identification
- **Year**: Current year (e.g., 2025)
- **Sequence**: 7-digit incrementing number (0000001, 0000002, etc.)
- **Uniqueness**: Each employee ID is unique across the organization

### 2. ID Generation Logic
- **Automatic Generation**: System automatically generates employee ID when employee is created
- **Year-Based**: Employee ID includes current year for easy identification
- **Sequential**: Numbers increment sequentially within each year
- **Reset**: Sequence resets to 0000001 each new year
- **Examples**: 
  - First employee in 2025: EMP-2025-0000001
  - Second employee in 2025: EMP-2025-0000002
  - First employee in 2026: EMP-2026-0000001

## Employee Management Process

### 1. Employee Creation
- **HR Action**: HR creates employee account (full name, position, email, department, base salary)
- **Position Assignment**: HR sets employee position (e.g., "Software Engineer", "Manager")
- **Department Selection**: HR selects department from dropdown of available departments
- **Salary Assignment**: HR sets monthly base salary (crucial for payroll calculation)
- **Employee ID Generation**: System automatically generates employee ID (format: EMP-YEAR-0000001)
- **Email Invitation**: System sends email invitation to employee
- **Account Setup**: Employee clicks email link to setup password
- **Login Access**: Employee can now login with email and password

### 2. Employee Information Management
- **Personal Details**: Full name, position, email, employee ID (EMP-YEAR-0000001)
- **Position Management**: Employee position (e.g., "Software Engineer", "Manager")
- **Department Assignment**: Employee assigned to specific department
- **Salary Management**: Monthly base salary for payroll calculation
- **Status Management**: Active/inactive employee status

## ID Card System

### 1. ID Card Generation
- **Individual Generation**: HR generates ID card for specific employee
- **Bulk Generation**: HR generates ID cards for entire organization
- **QR Code Creation**: System generates QR code with employee ID
- **ID Card Layout**: Full name, position, department, employee ID, QR code

### 2. ID Card Content
- **Employee Information**: Full name, position, department, employee ID (EMP-YEAR-0000001)
- **Position Display**: Employee position shown on ID card (e.g., "Software Engineer")
- **Employee ID Display**: Secondary employee ID shown on ID card (e.g., "EMP-2025-0000001")
- **QR Code**: Contains employee ID for kiosk scanning
- **Visual Design**: Professional ID card layout with company branding
- **Security**: QR code data encrypted and secure

### 3. ID Card Management
- **Regeneration**: HR can regenerate ID cards if needed
- **Deactivation**: HR can deactivate lost/stolen ID cards
- **Replacement**: HR can issue replacement ID cards
- **Bulk Operations**: Generate ID cards for multiple employees

## Kiosk System Integration

### 1. Attendance Recording Process
- **QR Code Scanning**: Employee scans ID card QR code at kiosk
- **Employee Identification**: System identifies employee from QR code data
- **Face Capture**: System captures employee photo after successful scan
- **Attendance Submission**: System submits attendance record
- **Confirmation**: Employee receives confirmation of attendance recording

### 2. Image Management
- **Photo Capture**: High-quality photo capture for attendance verification
- **Temporary Storage**: Photos stored temporarily for verification
- **Auto Deletion**: Photos automatically deleted after 2 days
- **Attendance Record**: Attendance record kept permanently (photo deleted)

### 3. Kiosk Features
- **User-Friendly Interface**: Simple, intuitive interface for employees
- **Error Handling**: Clear error messages for failed scans
- **Offline Capability**: Kiosk can work offline and sync when connected
- **Security**: Secure QR code scanning and data transmission

## Department-Employee Relationship

### 1. Hierarchical Structure
- **Department**: Top-level organizational unit
- **Department Head**: Assigned to manage specific department
- **Employees**: Assigned to specific department under department head
- **Clear Chain**: Department → Department Head → Employees

### 2. Access Control
- **Department Head Access**: Can only see employees in their department
- **Employee Access**: Can only see their own data
- **HR Access**: Can see all data across organization
- **Data Isolation**: Department heads cannot access other departments' data

### 3. Relationship Management
- **Assignment Rules**: Employees must be assigned to departments
- **Department Head Assignment**: Each department can have one department head
- **Employee Transfer**: HR can transfer employees between departments
- **Relationship Validation**: System validates all relationships

## Security and Permissions

### 1. Role-Based Access Control
- **HR Role**: Full access to all system features and data
- **Department Head Role**: Limited access to their department's data
- **Employee Role**: Access only to their own data and features
- **Page Restrictions**: Each role sees only their dedicated pages

### 2. Data Access Rules
- **HR Data Access**: Can view and modify all data across organization
- **Department Head Data Access**: Can only view employees in their department
- **Employee Data Access**: Can only view their own data
- **Cross-Department Restrictions**: Department heads cannot access other departments

### 3. Security Features
- **Password Security**: Strong password requirements and hashing
- **Email Verification**: Email verification required for account activation
- **Session Management**: Secure session handling and timeout
- **Audit Trail**: Complete audit trail of all user actions

## Key Features

### HR Management:
- **Complete Control**: Full access to all system features and data
- **Department Management**: Create, update, delete, and manage departments
- **Employee Management**: Create, update, delete, and manage employees
- **ID Card Generation**: Individual and bulk ID card generation
- **System Administration**: Complete system administration capabilities

### Department Management:
- **Department Creation**: Create and manage organizational departments
- **Department Head Assignment**: Assign and manage department heads
- **Relationship Management**: Maintain proper department hierarchies
- **Access Control**: Ensure proper data access restrictions

### Employee Management:
- **Employee Creation**: Create and manage employee accounts
- **Department Assignment**: Assign employees to departments
- **Salary Management**: Set and manage employee salaries
- **ID Card Generation**: Generate employee ID cards with QR codes

### Kiosk Integration:
- **QR Code Scanning**: Secure employee identification via QR codes
- **Face Capture**: Photo capture for attendance verification
- **Attendance Recording**: Seamless attendance recording process
- **Image Management**: Temporary photo storage with auto-deletion

This documentation provides the foundation for implementing a comprehensive user management system with proper role-based access control and integration with all other system components.
