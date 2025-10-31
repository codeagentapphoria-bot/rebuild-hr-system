# Attendance System Documentation - Correct Implementation

## Overview

This document defines the **correct attendance recording and calculation logic** for the employee attendance system. This replaces the flawed legacy implementation with accurate business rules.

## Core Attendance Rules

### Working Hours Structure
- **Morning Session**: 8:00 AM - 12:00 PM (4 hours)
- **Afternoon Session**: 1:00 PM - 5:00 PM (4 hours)
- **Total Daily Hours**: 8 hours
- **Break Time**: 12:00 PM - 1:00 PM (1 hour mandatory break)

### Grace Period Rules
- **Grace Period**: 15 minutes per hour
- **Late Deduction**: 1 hour deduction for every 15-minute grace period exceeded
- **Application**: Applied per hour, not per session

#### Grace Period Schedule:
- **8:00 AM**: Grace period 8:00-8:15 AM
- **9:00 AM**: Grace period 9:00-9:15 AM  
- **10:00 AM**: Grace period 10:00-10:15 AM
- **11:00 AM**: Grace period 11:00-11:15 AM
- **1:00 PM**: Grace period 1:00-1:15 PM
- **2:00 PM**: Grace period 2:00-2:15 PM
- **3:00 PM**: Grace period 3:00-3:15 PM
- **4:00 PM**: Grace period 4:00-4:15 PM

### Late Deduction Logic

#### Morning Session Examples:
- **Clock-in at 8:16 AM** → 1 hour deduction → Work 9:00 AM - 12:00 PM (3 hours)
- **Clock-in at 9:16 AM** → 2 hours deduction → Work 10:00 AM - 12:00 PM (2 hours)
- **Clock-in at 10:16 AM** → 3 hours deduction → Work 11:00 AM - 12:00 PM (1 hour)

#### Afternoon Session Examples:
- **Clock-in at 1:16 PM** → 1 hour deduction → Work 2:00 PM - 5:00 PM (3 hours)
- **Clock-in at 2:16 PM** → 2 hours deduction → Work 3:00 PM - 5:00 PM (2 hours)
- **Clock-in at 3:16 PM** → 3 hours deduction → Work 4:00 PM - 5:00 PM (1 hour)

### Logout Requirements

#### Morning Session:
- **Must logout before 1:00 PM**
- **Penalty**: If no logout before 1:00 PM → Lose entire 4 hours
- **Early logout**: Only get credit for actual hours worked
- **Example**: Logout at 11:00 AM → Get 3 hours (8:00-11:00)

#### Afternoon Session:
- **Must logout between 1:00 PM - 6:00 PM**
- **Early logout**: Only get credit for actual hours worked
- **Example**: Logout at 4:00 PM → Get 3 hours (1:00-4:00)

### Early Login Handling
- **Early login allowed from 7:00 AM** - Clock-in between 7:00 AM - 8:00 AM is treated as morning session
- **Computation starts at 8:00 AM** regardless of early login
- **Example**: Login at 7:00 AM → Treated as morning session, computation starts at 8:00 AM
- **Example**: Login at 7:30 AM → Treated as morning session, computation starts at 8:00 AM
- **Must still logout before 1:00 PM** for morning session

## Database Schema

### Why Both Date and Time Fields Are Necessary

Both the `attendance_records` and `overtime_requests` tables require both **DATE** and **TIME** fields because:

#### For Attendance Records:
- **DATE field**: Identifies which workday the attendance record belongs to
- **TIME fields**: Store exact clock-in/clock-out times for precise hour calculations
- **Example**: `date: '2025-01-15'` with `morning_login_time: '08:16:00'` means employee clocked in at 8:16 AM on January 15th

#### For Overtime Requests:
- **DATE field**: Links overtime to a specific workday
- **TIME fields**: Calculate actual overtime hours worked
- **Example**: `date: '2025-01-15'` with `start_time: '17:30:00'` and `end_time: '19:30:00'` means 2 hours overtime on January 15th

#### Benefits:
- **Precise Calculations**: Exact times enable accurate hour calculations
- **Date Range Queries**: Can query attendance/overtime for specific date ranges
- **Flexible Reporting**: Supports various reporting scenarios
- **Audit Trail**: Complete record of when employees worked

### Table: attendance_records
```sql
CREATE TABLE attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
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
    
    -- Status
    status VARCHAR(20) DEFAULT 'present', -- present, late, absent, half_day
    notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    UNIQUE(employee_id, date),
    CHECK (morning_hours_worked >= 0 AND morning_hours_worked <= 4),
    CHECK (afternoon_hours_worked >= 0 AND afternoon_hours_worked <= 4),
    CHECK (total_hours_worked >= 0 AND total_hours_worked <= 8),
    CHECK (status IN ('present', 'late', 'absent', 'half_day'))
);
```

### Table: overtime_requests
```sql
CREATE TABLE overtime_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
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
    requested_by UUID REFERENCES users(id),
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP,
    approval_notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (requested_hours > 0 AND requested_hours <= 12), -- Allow up to 12 hours for weekend/overtime
    CHECK (approved_hours >= 0 AND approved_hours <= requested_hours),
    CHECK (status IN ('pending', 'approved', 'denied'))
);
```

## Overtime Management

### Purpose
The overtime system is designed to **record overtime hours worked**, not to calculate overtime pay. This provides a record of additional hours for reporting and tracking purposes.

### Overtime Process
1. **Employee Request**: Employee requests overtime with specific hours, date, and reason
2. **Department Head Approval**: Department head reviews and approves/denies the request
3. **Overtime Recording**: Approved overtime hours are recorded in the system
4. **Reporting**: Overtime hours can be used for reports and analytics

### Key Points
- **No Pay Calculation**: Overtime hours are recorded for tracking only
- **Approval Required**: All overtime must be pre-approved by department head
- **Separate from Regular Hours**: Overtime hours are tracked separately from regular attendance
- **Reporting Purpose**: Used for workload analysis and employee performance tracking
- **Weekend Overtime**: Overtime can be requested for any day including weekends (Saturday/Sunday)

### Overtime Scenarios
- **Weekday Overtime**: Additional hours after regular 8-hour workday
- **Weekend Overtime**: Work performed on Saturday or Sunday
- **Holiday Overtime**: Work performed on company holidays
- **Emergency Overtime**: Urgent work requiring immediate attention

### Integration with Attendance
- **Weekday Overtime**: Additional to regular 8-hour workday
- **Weekend Overtime**: Standalone work (no regular attendance required)
- **Regular attendance rules**: Only apply to weekday regular hours
- **Overtime hours**: Recorded in separate table, not mixed with regular hours

## Calculation Logic

### Grace Period Calculation
```typescript
function calculateGracePeriodDeduction(loginTime: number, sessionStart: number): number {
  const gracePeriodMinutes = 15;
  const gracePeriodHours = gracePeriodMinutes / 60;
  
  // Calculate how many grace periods exceeded
  const timeAfterStart = loginTime - sessionStart;
  
  if (timeAfterStart <= gracePeriodHours) {
    return 0; // No deduction
  }
  
  // Calculate deduction in hours (rounded up)
  const deductionHours = Math.ceil(timeAfterStart);
  return Math.min(deductionHours, 4); // Max 4 hours per session
}
```

### Session Hours Calculation
```typescript
function calculateSessionHours(
  loginTime: number,
  logoutTime: number,
  sessionStart: number,
  sessionEnd: number
): { hoursWorked: number; lateDeduction: number } {
  
  // Calculate late deduction
  const lateDeduction = calculateGracePeriodDeduction(loginTime, sessionStart);
  
  // Effective start time (after grace period deduction)
  const effectiveStartTime = sessionStart + lateDeduction;
  
  // Calculate actual hours worked
  const actualStartTime = Math.max(effectiveStartTime, loginTime);
  const actualEndTime = Math.min(sessionEnd, logoutTime);
  
  const hoursWorked = Math.max(0, actualEndTime - actualStartTime);
  
  return {
    hoursWorked: Math.min(hoursWorked, 4 - lateDeduction),
    lateDeduction
  };
}
```

## Example Calculations

### Example 1: Perfect Attendance
- **Morning**: 8:00 AM - 12:00 PM
- **Afternoon**: 1:00 PM - 5:00 PM
- **Result**: 8 hours worked, 0 late deduction

### Example 2: Late Morning
- **Morning**: 8:16 AM - 12:00 PM (1 hour late deduction)
- **Afternoon**: 1:00 PM - 5:00 PM
- **Result**: 7 hours worked (3 morning + 4 afternoon), 1 hour late deduction, status: 'late'

### Example 3: Early Logout
- **Morning**: 8:00 AM - 11:00 AM (early logout)
- **Afternoon**: 1:00 PM - 5:00 PM
- **Result**: 7 hours worked (3 morning + 4 afternoon), 0 late deduction

### Example 4: Half Day
- **Morning**: 8:00 AM - 12:00 PM
- **Afternoon**: No attendance
- **Result**: 4 hours worked, 0 late deduction, status: 'half_day'

### Example 5: Missing Morning Logout
- **Morning**: 8:00 AM - No logout (penalty)
- **Afternoon**: 1:00 PM - 5:00 PM
- **Result**: 4 hours worked (0 morning + 4 afternoon), 0 late deduction

## Overtime Examples

### Example 1: Weekday Overtime
- **Date**: 2025-01-15 (Wednesday)
- **Regular Hours**: 8:00 AM - 5:00 PM (8 hours)
- **Overtime**: 5:30 PM - 7:30 PM (2 hours)
- **Total**: 10 hours (8 regular + 2 overtime)

### Example 2: Weekend Overtime
- **Date**: 2025-01-18 (Saturday)
- **Regular Hours**: None (weekend)
- **Overtime**: 9:00 AM - 3:00 PM (6 hours)
- **Total**: 6 hours (all overtime)

### Example 3: Sunday Emergency Overtime
- **Date**: 2025-01-19 (Sunday)
- **Regular Hours**: None (weekend)
- **Overtime**: 2:00 PM - 6:00 PM (4 hours)
- **Total**: 4 hours (all overtime)

## Status Determination

### Daily Status Logic:
- **Present**: 8 hours worked with no late deductions
- **Late**: 8 hours worked but with late deductions (clocked in late)
- **Half Day**: 4 hours worked (morning or afternoon only)
- **Absent**: 0 hours worked

### Status Examples:
- **Present**: Clock in 8:00 AM, work full 8 hours
- **Late**: Clock in 8:16 AM, work 7 hours (3 morning + 4 afternoon) due to 1 hour late deduction
- **Half Day**: Work only morning session (4 hours) or only afternoon session (4 hours)
- **Absent**: No attendance recorded for the day

### Late Deduction Impact:
- Late deductions reduce worked hours and change status to "Late"
- Status "Late" indicates employee worked full day but with time deductions
- Status "Present" indicates perfect attendance with no deductions

## Integration with Payroll

### Payroll Integration:
- **Total Worked Hours**: Sum of all daily attendance hours for the month (includes actual worked hours + leave hours)
- **Leave Integration**: Leave hours are included in attendance system's total worked hours
- **Gross Pay Calculation**: `(total_worked_hours / monthly_working_hours) * monthly_salary`
- **Status Impact**: Present, Late, Half Day, Absent status affects payroll calculations
- **Time Corrections**: Approved corrections update attendance hours for payroll

### Payroll Data Flow:
- **Daily Hours**: Attendance system calculates daily hours worked (including leave days)
- **Monthly Aggregation**: Payroll system uses attendance system's total worked hours
- **Overtime Hours**: Overtime hours tracked separately from attendance system
- **No Duplication**: Leave hours are not added separately (already included in attendance)
- **Paystub Display**: Total work hours and overtime hours shown on employee paystubs

## Time Correction Request System

### Purpose
The time correction system allows employees to request corrections for missed time-in or time-out records to avoid penalties and deductions. This provides a fair way to handle genuine mistakes while maintaining attendance accuracy.

### Time Correction Process
1. **Employee Request**: Employee submits correction request with actual times and reason
2. **System Validation**: Validates request against business rules
3. **Department Head Review**: Department head reviews and can modify times
4. **Approval/Denial**: Department head approves or denies with comments
5. **Attendance Update**: Approved corrections update attendance records
6. **Notification**: Both parties receive notification of status change

### Request Types
- **Time-In Correction**: Employee forgot to clock in
- **Time-Out Correction**: Employee forgot to clock out
- **Both Corrections**: Employee forgot both time-in and time-out for same session
- **Multiple Sessions**: Can request corrections for morning and/or afternoon sessions

### Request Limitations
- **Time Window**: Must be submitted within 1 week of the missed attendance
- **Frequency**: No limit on number of corrections per employee per month
- **Working Days Only**: Only Monday to Friday, 8:00 AM - 5:00 PM
- **Payroll Lock**: Cannot request corrections if payroll for that month is already processed

### Database Schema

#### Table: time_correction_requests
```sql
CREATE TABLE time_correction_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    
    -- Correction Details
    correction_type VARCHAR(20) NOT NULL, -- morning_in, morning_out, afternoon_in, afternoon_out
    requested_time TIME NOT NULL,
    reason TEXT NOT NULL,
    
    -- Approval Details
    approved_time TIME, -- Final approved time (may be modified by department head)
    status VARCHAR(20) DEFAULT 'pending', -- pending, approved, denied
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP,
    approval_comments TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (correction_type IN ('morning_in', 'morning_out', 'afternoon_in', 'afternoon_out')),
    CHECK (status IN ('pending', 'approved', 'denied')),
    CHECK (requested_time >= '08:00:00' AND requested_time <= '17:00:00'),
    UNIQUE(employee_id, date, correction_type) -- One correction per session per day
);
```

#### Updated Table: attendance_records
```sql
-- Add correction tracking to attendance_records
ALTER TABLE attendance_records ADD COLUMN is_corrected BOOLEAN DEFAULT FALSE;
ALTER TABLE attendance_records ADD COLUMN correction_count INTEGER DEFAULT 0;
```

### Request Validation Rules

#### System Validation (Employee Side):
- **Working Hours**: Requested time must be between 8:00 AM - 5:00 PM
- **Not Future**: Requested time cannot be in the future
- **Reasonable Time**: Requested time must be realistic (not 2:00 AM)
- **Time Window**: Request must be within 1 week of the date
- **Payroll Lock**: Cannot request if payroll for that month is processed
- **Working Days**: Only Monday to Friday allowed

#### Department Head Validation:
- **Business Justification**: Review reason for correction
- **Time Modification**: Can modify requested time if needed
- **Comment Required**: Must provide comments for approval/denial

### Approval Process

#### Department Head Actions:
1. **Review Request**: Check employee's requested time and reason
2. **Modify Time**: Can change the requested time if needed
3. **Add Comments**: Must provide comments explaining decision
4. **Approve/Deny**: Make final decision on the request

#### Notification System:
- **Employee Notification**: 
  - "Your time correction request has been approved/denied"
  - Include approved time and department head comments
- **Department Head Notification**:
  - "New time correction request from [Employee Name]"
  - Include requested time, reason, and date

### Integration with Attendance

#### After Approval:
- **Replace Original Record**: Updates existing attendance record
- **Create Missing Record**: Creates attendance record if none existed
- **Status Flag**: Sets `is_corrected: true` flag
- **Correction Count**: Increments `correction_count`
- **Recalculate Hours**: Recalculates hours worked and late deductions
- **Update Status**: Maintains original status (Present/Late/Half Day/Absent)

#### After Denial:
- **No Changes**: Attendance record remains unchanged
- **Notification**: Employee receives denial notification with reason

### Time Correction Examples

#### Example 1: Morning Time-In Correction
- **Date**: 2025-01-15
- **Employee Request**: morning_in correction to 8:00 AM
- **Reason**: "Forgot to clock in, arrived at 8:00 AM"
- **Department Head**: Approves as requested
- **Result**: Morning session updated, no late deduction, status remains Present

#### Example 2: Afternoon Time-Out Correction
- **Date**: 2025-01-15
- **Employee Request**: afternoon_out correction to 5:00 PM
- **Reason**: "Forgot to clock out, left at 5:00 PM"
- **Department Head**: Modifies to 4:45 PM with comment "Based on security logs"
- **Result**: Afternoon session updated to 4:45 PM logout

#### Example 3: Both Morning Corrections
- **Date**: 2025-01-15
- **Employee Request**: morning_in to 8:00 AM, morning_out to 12:00 PM
- **Reason**: "Forgot both morning clock in and out"
- **Department Head**: Approves both corrections
- **Result**: Complete morning session created, 4 hours worked

### Payroll Integration

#### Payroll Lock Mechanism:
- **Before Payroll**: Time corrections allowed and processed normally
- **After Payroll**: System prevents new correction requests for processed months
- **Department Head Restriction**: Cannot approve/deny corrections for processed payroll months

#### Impact on Payroll:
- **Approved Corrections**: Automatically recalculate hours and deductions
- **Status Tracking**: Maintains correction history for audit purposes
- **No Retroactive Changes**: Once payroll is processed, no further corrections allowed

### Audit Trail

#### Tracking Information:
- **Original Request**: Employee's requested time and reason
- **Final Approval**: Department head's approved time and comments
- **Status History**: Complete approval/denial history
- **Correction Count**: Number of corrections per employee per period

#### Reporting:
- **Employee Reports**: Personal correction history
- **Department Reports**: Correction requests by department
- **Audit Reports**: All corrections with approval details

## Key Differences from Legacy System

1. **Grace Period**: 15 minutes per hour (not 30 minutes per session)
2. **Late Deduction**: Applied per hour, not per session
3. **Logout Requirements**: Strict logout requirements with penalties
4. **Early Login**: Computation always starts at 8:00 AM
5. **Status Logic**: Based on total hours worked, not deductions
6. **Database Structure**: Separate morning/afternoon fields for clarity
7. **Time Correction**: Comprehensive correction system with approval workflow
8. **Payroll Integration**: Payroll lock prevents corrections after processing

This documentation provides the foundation for implementing a correct, consistent attendance system with time correction capabilities that eliminates the discrepancies found in the legacy code.
