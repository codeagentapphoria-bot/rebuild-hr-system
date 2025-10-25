# Payroll Management System Documentation

## Overview

The payroll management system automatically generates monthly payroll for the entire organization, integrating attendance, leave, benefits, and deductions data. It provides a comprehensive workflow from automatic generation to department head approval and employee distribution, ensuring accurate payroll processing with proper audit trails.

## Core Payroll Management Rules

### Payroll Generation Process
- **Automatic Generation**: System automatically creates payroll every month for the whole company
- **Department Distribution**: Payroll automatically sent to each department head in PDF format
- **Individual Pages**: Each page contains paystubs for one employee
- **Monthly Periods**: Each month is a separate payroll period (1st to end of month)

### Payroll Workflow
1. **Automatic Generation**: System generates payroll at month-end (6:00 PM cut-off)
2. **Department Distribution**: PDFs sent to department heads for review
3. **Department Head Review**: Can approve or request HR review for corrections
4. **HR Corrections**: HR can fix issues and reprocess payroll
5. **Final Approval**: All department heads must approve before employee distribution
6. **Employee Distribution**: Individual paystub PDFs sent to employees

### Payroll Computation Formula
- **Gross Pay**: `(total_worked_hours / monthly_working_hours) * monthly_salary`
- **Net Pay**: `gross_pay + total_benefits - total_deductions`
- **Monthly Working Hours**: Varies by month (21, 22, 23 working days × 8 hours)
- **No Work No Pay**: If employee doesn't work the whole month, no pay, no benefits, no deductions
- **Note**: `total_worked_hours` includes both actual worked hours and leave hours (from attendance system)

## Database Schema

### Table: payroll_periods
```sql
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
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (status IN ('draft', 'processing', 'department_review', 'hr_review', 'approved', 'distributed', 'completed')),
    CHECK (total_working_days > 0),
    CHECK (total_working_hours > 0),
    CHECK (end_date >= start_date)
);
```

### Table: payroll_records
```sql
CREATE TABLE payroll_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_period_id UUID NOT NULL REFERENCES payroll_periods(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    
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
    department_head_id UUID REFERENCES users(id),
    department_head_approved_at TIMESTAMP,
    hr_approved_at TIMESTAMP,
    distributed_at TIMESTAMP,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (monthly_salary > 0),
    CHECK (total_hours >= 0),
    CHECK (gross_pay >= 0),
    CHECK (net_pay >= 0),
    CHECK (status IN ('pending', 'approved_by_department', 'approved_by_hr', 'distributed'))
);
```

### Table: payroll_benefits
```sql
CREATE TABLE payroll_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_record_id UUID NOT NULL REFERENCES payroll_records(id) ON DELETE CASCADE,
    benefit_type_id UUID NOT NULL REFERENCES benefit_types(id),
    
    -- Benefit Details
    benefit_name VARCHAR(100) NOT NULL,
    benefit_category VARCHAR(50) NOT NULL,
    benefit_amount DECIMAL(10,2) NOT NULL,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (benefit_amount > 0)
);
```

### Table: payroll_deductions
```sql
CREATE TABLE payroll_deductions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_record_id UUID NOT NULL REFERENCES payroll_records(id) ON DELETE CASCADE,
    deduction_type_id UUID NOT NULL REFERENCES deduction_types(id),
    
    -- Deduction Details
    deduction_name VARCHAR(100) NOT NULL,
    deduction_category VARCHAR(50) NOT NULL,
    deduction_amount DECIMAL(10,2) NOT NULL,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (deduction_amount > 0)
);
```

### Table: payroll_history
```sql
CREATE TABLE payroll_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_period_id UUID NOT NULL REFERENCES payroll_periods(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL, -- generated, department_approved, hr_approved, distributed, reprocessed
    performed_by UUID REFERENCES users(id),
    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    
    -- Constraints
    CHECK (action IN ('generated', 'department_approved', 'hr_approved', 'distributed', 'reprocessed'))
);
```

## Payroll Generation Process

### 1. Automatic Payroll Generation
- **Trigger**: End of month at 6:00 PM
- **Data Collection**: Gathers attendance, leave, benefits, and deductions data
- **Calculation**: Computes gross pay, benefits, deductions, and net pay for each employee
- **PDF Generation**: Creates department-wise PDF files with individual paystubs
- **Status Update**: Sets payroll status to 'processing'

### 2. Department Distribution
- **PDF Distribution**: Automatically sends PDFs to department heads
- **Individual Pages**: Each page contains one employee's paystub
- **Department Grouping**: Employees grouped by department in PDF
- **Status Update**: Sets payroll status to 'department_review'

### 3. Department Head Review
- **Review Process**: Department head reviews payroll for their employees
- **Approval**: Can approve payroll if correct
- **Request Review**: Can request HR review if issues found
- **Mistake Reporting**: Can report specific mistakes or discrepancies

### 4. HR Review and Corrections
- **Issue Resolution**: HR can fix missing benefits, incorrect deductions, etc.
- **Data Configuration**: HR can modify benefits and deductions assignments
- **Reprocess Payroll**: HR can manually reprocess payroll after corrections
- **Status Management**: HR can change payroll status to 'completed' after all approvals

### 5. Employee Distribution
- **Final Approval**: All department heads must approve before distribution
- **Individual PDFs**: Each employee receives their own paystub PDF
- **Download Access**: Employees can download paystubs through the system
- **Status Update**: Sets payroll status to 'distributed'

## Payroll Computation Logic

### Gross Pay Calculation
```typescript
function calculateGrossPay(
  totalWorkedHours: number, // includes actual worked hours + leave hours
  monthlyWorkingHours: number,
  monthlySalary: number
): number {
  const grossPay = (totalWorkedHours / monthlyWorkingHours) * monthlySalary;
  return Math.max(0, grossPay); // No negative pay
}
```

### Net Pay Calculation
```typescript
function calculateNetPay(
  grossPay: number,
  totalBenefits: number,
  totalDeductions: number
): number {
  const netPay = grossPay + totalBenefits - totalDeductions;
  return Math.max(0, netPay); // No negative pay
}
```

### Monthly Working Hours
- **January**: 23 working days × 8 hours = 184 hours
- **February**: 21 working days × 8 hours = 168 hours (non-leap year)
- **March**: 22 working days × 8 hours = 176 hours
- **April**: 22 working days × 8 hours = 176 hours
- **May**: 23 working days × 8 hours = 184 hours
- **June**: 21 working days × 8 hours = 168 hours
- **July**: 23 working days × 8 hours = 184 hours
- **August**: 22 working days × 8 hours = 176 hours
- **September**: 21 working days × 8 hours = 168 hours
- **October**: 23 working days × 8 hours = 184 hours
- **November**: 21 working days × 8 hours = 168 hours
- **December**: 22 working days × 8 hours = 176 hours

## Integration with Other Systems

### Attendance System Integration
- **Total Worked Hours**: Sum of all daily attendance hours for the month (includes actual worked hours + leave hours)
- **Late Deductions**: Already calculated in attendance system
- **Status Tracking**: Present, Late, Half Day, Absent status affects payroll
- **Time Corrections**: Approved corrections update attendance hours
- **Leave Integration**: Leave hours are included in attendance system's total worked hours

### Leave Management Integration
- **Leave Processing**: Approved leave creates "on leave" attendance records
- **Leave Hours**: 8 hours per approved leave day (included in attendance system)
- **Leave Types**: Different leave types tracked separately
- **Balance Deduction**: Leave balances updated after payroll processing
- **No Duplication**: Leave hours are not added separately in payroll (already in attendance)

### Benefits Management Integration
- **Monthly Benefits**: Applied every payroll period
- **Annual Benefits**: Applied on specified month/day
- **Individual Benefits**: HR can modify individual employee benefits
- **Benefit Categories**: Grouped by Allowances, Bonuses, Insurance, Perks

### Deductions Management Integration
- **Monthly Deductions**: Applied every payroll period
- **Loan Tracking**: Balance updates after each payment
- **Individual Deductions**: Assigned to specific employees
- **Deduction Categories**: Grouped by GIS Loans, HDMF Loans, Bank Loans

### Overtime Management Integration
- **Overtime Hours**: Total overtime hours from approved overtime requests
- **Overtime Tracking**: Overtime hours recorded for reporting purposes only
- **No Overtime Pay**: Overtime hours are tracked but not included in pay calculation
- **Paystub Display**: Overtime hours shown on employee paystubs for transparency

## Paystub Format

### Basic Information
- **Paystub Header**: Company name, paystub title
- **Month/Year**: Period covered (e.g., "September 1 - 30, 2025")
- **Employee ID**: Unique employee identifier
- **Employee Name**: Full employee name
- **Department**: Employee's department

### Salary Details
- **Basic Salary**: Monthly salary amount
- **Total Work Hours**: Combined worked and leave hours
- **Overtime Hours**: Total overtime hours worked (from overtime requests)
- **Gross Pay**: Calculated based on hours worked

### Benefits Breakdown
- **Allowances**: PERA, Transportation, Hazard Pay, etc.
- **Bonuses**: Christmas bonus, performance bonus, etc.
- **Insurance**: Health insurance, life insurance, etc.
- **Perks**: Gym membership, company car, etc.
- **Total Benefits**: Sum of all benefits

### Deductions Breakdown
- **GIS Loans**: CONSOL, EML, EAL, Policy, etc.
- **HDMF Loans**: MPL, CAL, MP2
- **Bank Loans**: LBP, DBP, CSB, LMPC, UCPB
- **Total Deductions**: Sum of all deductions

### Final Calculation
- **Net Pay**: Final amount after all calculations
- **Payment Method**: How payment will be made
- **Pay Date**: When payment will be processed

## Payroll Status Management

### Status Flow
1. **Draft**: Payroll period created but not yet processed
2. **Processing**: Payroll generation in progress
3. **Department Review**: Sent to department heads for review
4. **HR Review**: HR reviewing corrections and issues
5. **Approved**: All department heads approved
6. **Distributed**: Sent to employees
7. **Completed**: Final status after distribution

### Status Transitions
- **Draft → Processing**: Automatic generation starts
- **Processing → Department Review**: PDFs sent to department heads
- **Department Review → HR Review**: Department head requests HR review
- **HR Review → Approved**: HR completes corrections and approvals
- **Approved → Distributed**: Payroll sent to employees
- **Distributed → Completed**: Final status

## Error Handling and Corrections

### Missing Data Handling
- **No Work No Pay**: Employees with no attendance get no pay
- **Missing Benefits**: HR can add missing benefits manually
- **Missing Deductions**: HR can add missing deductions manually
- **Data Validation**: System validates all payroll data before generation

### Correction Process
- **HR Corrections**: HR can modify benefits and deductions
- **Reprocess Payroll**: HR can manually reprocess after corrections
- **Status Reset**: Payroll status can be reset for reprocessing
- **Audit Trail**: All corrections tracked in payroll history

### Data Validation Rules
- **No Negative Pay**: Net pay cannot be negative
- **Valid Hours**: Total hours cannot exceed monthly working hours
- **Valid Benefits**: Benefits must be assigned to employee
- **Valid Deductions**: Deductions must be assigned to employee

## Reporting and Analytics

### Payroll Reports
- **Department Summary**: Payroll summary by department
- **Employee Summary**: Individual employee payroll history
- **Cost Analysis**: Total payroll costs by department
- **Trend Analysis**: Payroll trends over time

### Audit Reports
- **Payroll History**: Complete history of payroll changes
- **Correction Log**: All payroll corrections and reasons
- **Approval Log**: Department head and HR approval history
- **Distribution Log**: Employee distribution history

### Financial Reports
- **Total Payroll**: Company-wide payroll costs
- **Benefits Cost**: Total benefits paid
- **Deductions Collected**: Total deductions collected
- **Net Pay**: Total net pay distributed

## Key Features

### Automatic Processing:
- **Monthly Generation**: Automatic payroll generation every month
- **Data Integration**: Seamless integration with all systems
- **PDF Generation**: Automatic PDF creation and distribution
- **Status Tracking**: Complete payroll status management

### Approval Workflow:
- **Department Review**: Department head approval process
- **HR Review**: HR correction and approval process
- **Final Approval**: All approvals required before distribution
- **Status Management**: Complete status tracking and management

### Integration:
- **Attendance System**: Hours and status integration
- **Leave Management**: Leave hours and balance integration
- **Benefits Management**: Benefits calculation and application
- **Deductions Management**: Deductions calculation and application

### Data Management:
- **Audit Trail**: Complete payroll history tracking
- **Correction Process**: HR correction and reprocessing
- **Status Management**: Payroll status tracking and management
- **PDF Management**: Paystub generation and distribution

This documentation provides the foundation for implementing a comprehensive payroll management system that integrates all previous systems and handles the complete payroll workflow from generation to distribution.
