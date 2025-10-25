# Leave Management System Documentation

## Overview

The leave management system handles employee leave requests with a two-step approval process (Department Head → HR). It manages leave types, balances, and integrates with the attendance system to track leave days and hours.

## Core Leave Management Rules

### Leave Request Process
1. **Employee Request**: Employee submits leave request with dates and leave type
2. **Department Head Review**: Department head approves or denies the request
3. **HR Review**: If approved by department head, HR reviews and makes final decision
4. **Attendance Integration**: Approved leave creates attendance records with "on leave" status
5. **Balance Deduction**: Approved leave deducts from employee's leave balance

### Leave Types Management
- **HR Controlled**: HR creates and manages all leave types
- **Unlimited/Limited**: Each leave type can be unlimited or have specific day limits
- **Default Assignment**: New employees automatically get all leave types (except gender-specific)
- **Gender-Specific**: Some leave types (e.g., maternity) apply only to specific genders

### Leave Request Rules
- **Full Day Only**: All leave requests are for complete 8-hour days
- **Weekend Exclusion**: Weekends automatically excluded from leave calculations
- **No Overlapping**: Cannot request overlapping leave dates
- **Consecutive Allowed**: Can request consecutive days (needs approval)
- **Advance Notice**: 1 week advance notice required (except sick leave)

### Sick Leave Exception
- **Same-Day Requests**: Sick leave can be requested same day
- **Unlimited Balance**: Sick leave typically has unlimited balance
- **Same Process**: Still requires Department Head → HR approval

## Database Schema

### Table: leave_types
```sql
CREATE TABLE leave_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_unlimited BOOLEAN DEFAULT FALSE,
    default_days INTEGER DEFAULT 0, -- Only used if is_unlimited = FALSE
    is_gender_specific BOOLEAN DEFAULT FALSE,
    applicable_gender VARCHAR(10), -- 'male', 'female', or NULL
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (is_unlimited = TRUE OR default_days > 0),
    CHECK (applicable_gender IN ('male', 'female') OR applicable_gender IS NULL)
);
```

### Table: employee_leave_balances
```sql
CREATE TABLE employee_leave_balances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type_id UUID NOT NULL REFERENCES leave_types(id) ON DELETE CASCADE,
    remaining_days INTEGER DEFAULT 0,
    is_unlimited BOOLEAN DEFAULT FALSE,
    year INTEGER NOT NULL, -- For annual reset tracking
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    UNIQUE(employee_id, leave_type_id, year),
    CHECK (is_unlimited = TRUE OR remaining_days >= 0)
);
```

### Table: leave_requests
```sql
CREATE TABLE leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type_id UUID NOT NULL REFERENCES leave_types(id),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days INTEGER NOT NULL, -- Calculated excluding weekends
    reason TEXT NOT NULL,
    
    -- Approval Workflow
    status VARCHAR(30) DEFAULT 'pending_department_head',
    department_head_approved_by UUID REFERENCES users(id),
    department_head_approved_at TIMESTAMP,
    department_head_comments TEXT,
    
    hr_approved_by UUID REFERENCES users(id),
    hr_approved_at TIMESTAMP,
    hr_comments TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (status IN ('pending_department_head', 'approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr')),
    CHECK (start_date <= end_date),
    CHECK (total_days > 0),
    CHECK (end_date >= CURRENT_DATE - INTERVAL '7 days') -- Cannot request more than 1 week in past
);
```

### Updated Table: attendance_records
```sql
-- Add leave tracking to attendance_records
ALTER TABLE attendance_records ADD COLUMN leave_request_id UUID REFERENCES leave_requests(id);
ALTER TABLE attendance_records ADD COLUMN leave_type_name VARCHAR(100);
```

## Leave Request Workflow

### 1. Employee Request Submission
- **Validation**: Check advance notice (1 week, except sick leave)
- **Balance Check**: Verify sufficient leave balance
- **Overlap Check**: Ensure no overlapping requests
- **Weekend Calculation**: Automatically exclude weekends from total days

### 2. Department Head Review
- **Actions**: Approve or Deny
- **Comments**: Required for both approval and denial
- **Notification**: Employee notified of decision

### 3. HR Review (if approved by department head)
- **Actions**: Approve or Deny
- **Comments**: Required for both approval and denial
- **Final Decision**: HR decision is final

### 4. Leave Processing (if approved by HR)
- **Balance Deduction**: Deduct days from employee balance
- **Attendance Creation**: Create attendance records for each leave day
- **Status Update**: Mark attendance as "on leave" with leave type

## Leave Balance Management

### Annual Reset Process
- **Reset Period**: Every year (typically January 1st)
- **Default Assignment**: All employees get default balances for each leave type
- **No Carryover**: Unused balances do not carry over to next year

### Manual Balance Addition
- **HR Control**: HR can manually add days to employee balances
- **Individual Assignment**: Can add balances to specific employees
- **No History Tracking**: Manual additions are not tracked for audit

### Balance Validation
- **Request Validation**: System prevents requests exceeding available balance
- **No Negative Balances**: Balances cannot go below zero
- **Unlimited Types**: Unlimited leave types bypass balance checks

## Leave Request Validation Rules

### Employee Side Validation:
- **Advance Notice**: 1 week advance notice (except sick leave)
- **Balance Check**: Sufficient leave balance available
- **No Overlapping**: No overlapping leave dates
- **Working Days**: Only Monday to Friday
- **Future Dates**: Cannot request dates in the past (except sick leave)

### System Validation:
- **Weekend Exclusion**: Automatically exclude weekends from calculations
- **Consecutive Days**: Allow consecutive day requests
- **Leave Type Assignment**: Verify employee has access to requested leave type
- **Gender Restrictions**: Apply gender-specific leave type rules

## Approval Process

### Department Head Actions:
1. **Review Request**: Check employee's leave request details
2. **Add Comments**: Provide comments explaining decision
3. **Approve/Deny**: Make decision on the request
4. **Forward to HR**: If approved, forward to HR for final review

### HR Actions:
1. **Review Request**: Check department head's approval and comments
2. **Add Comments**: Provide comments explaining final decision
3. **Approve/Deny**: Make final decision on the request
4. **Process Leave**: If approved, process leave and update balances

### Notification System:
- **Department Head**: "New leave request from [Employee Name]"
- **HR**: "Leave request approved by department head from [Employee Name]"
- **Employee**: "Your leave request has been approved/denied by [Department Head/HR]"

## Integration with Attendance

### Attendance Record Creation:
- **Status**: "on leave" status for each leave day
- **Leave Type**: Display which leave type was used
- **Hours**: 8 hours credited for each leave day
- **Integration**: Links to leave_request_id for tracking

### Payroll Integration:
- **Leave Processing**: Approved leave creates "on leave" attendance records with 8 hours each
- **Attendance Integration**: Leave hours are included in attendance system's total worked hours
- **Payroll Calculation**: Leave hours are already included in attendance system (no separate addition)
- **Payroll Lock**: No leave approval after payroll processing
- **Balance Deduction**: Leave balances updated after payroll processing
- **Paystub Display**: Leave days shown on employee paystubs

## Leave Request Examples

### Example 1: Vacation Leave Request
- **Employee**: Requests 5 days vacation (Monday-Friday)
- **Department Head**: Approves with comment "Workload manageable"
- **HR**: Approves with comment "Within policy limits"
- **Result**: 5 days deducted from vacation balance, 5 attendance records created

### Example 2: Sick Leave Request (Same Day)
- **Employee**: Requests sick leave for today
- **Department Head**: Approves with comment "Employee confirmed sick"
- **HR**: Approves with comment "Emergency sick leave approved"
- **Result**: 1 day deducted from sick balance, 1 attendance record created

### Example 3: Maternity Leave Request
- **Employee**: Female employee requests 90 days maternity leave
- **Department Head**: Approves with comment "Medical documentation provided"
- **HR**: Approves with comment "Maternity leave policy applied"
- **Result**: 90 days deducted from maternity balance, 90 attendance records created

## Reporting Capabilities

### Employee Reports:
- **Leave History**: Personal leave requests and status
- **Balance Summary**: Current leave balances by type
- **Usage Statistics**: Leave usage patterns and trends

### Department Reports:
- **Leave Summary**: Leave requests by department
- **Approval Statistics**: Department head approval rates
- **Workload Impact**: Leave impact on department operations

### HR Reports:
- **Leave Overview**: All leave requests and approvals
- **Balance Reports**: Employee leave balances by type
- **Policy Compliance**: Leave policy adherence and violations

## Key Features

### Leave Type Management:
- **HR Controlled**: Complete control over leave types and policies
- **Flexible Configuration**: Unlimited or limited leave types
- **Gender-Specific**: Support for gender-specific leave types

### Approval Workflow:
- **Two-Step Process**: Department Head → HR approval
- **Comment System**: Required comments for all decisions
- **Notification System**: Automated notifications for all parties

### Balance Management:
- **Annual Reset**: Automatic balance reset each year
- **Manual Addition**: HR can add balances manually
- **Real-Time Validation**: Prevents over-requesting

### Integration:
- **Attendance System**: Seamless integration with attendance tracking
- **Payroll System**: Proper integration with payroll processing
- **Reporting System**: Comprehensive reporting capabilities

This documentation provides the foundation for implementing a comprehensive leave management system that handles all aspects of employee leave requests, approvals, and tracking.
