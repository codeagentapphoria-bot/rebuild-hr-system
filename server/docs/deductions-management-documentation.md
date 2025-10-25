# Deductions Management System Documentation

## Overview

The deductions management system allows HR to create and manage employee loan deductions with individual assignment and balance tracking. It supports different deduction categories, variable amounts per employee, and comprehensive loan management while maintaining accurate balance tracking and payroll integration.

## Core Deductions Management Rules

### Deduction Type Management
- **HR Controlled**: Only HR can create, modify, and manage deduction types
- **Individual Assignment**: Deductions are assigned to individual employees who avail loans
- **Variable Amounts**: Deduction amounts vary per employee based on loan terms
- **Balance Tracking**: System tracks total loan amount and remaining balance

### Deduction Categories
- **GIS Loans**: Government Insurance System loans (CONSOL, EML, EAL, Policy, Opt Life, HELP, GFAL, MPL, CPL)
- **HDMF Loans**: Home Development Mutual Fund loans (MPL, CAL, MP2)
- **Bank Loans**: Individual bank loans (LBP, DBP, CSB, LMPC, UCPB)
- **Custom Loans**: HR-defined additional loan types

### Deduction Application
- **Individual Assignment**: Unlike benefits (universal), deductions are assigned to specific employees
- **Loan Availment**: Employees avail loans outside the system, HR assigns deductions
- **Balance Management**: HR tracks original loan amount and remaining balance
- **Monthly Deduction**: Fixed monthly amount until loan is fully paid

### Deduction Status Control
- **Active/Inactive**: HR can activate or deactivate deduction types
- **Individual Removal**: HR can remove deductions from individual employees
- **Loan Completion**: Deductions automatically end when loan is fully paid
- **No Defaults**: No automatic loan defaults or penalties

## Database Schema

### Table: deduction_categories
```sql
CREATE TABLE deduction_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Table: deduction_types
```sql
CREATE TABLE deduction_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    category_id UUID NOT NULL REFERENCES deduction_categories(id),
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Table: employee_deductions
```sql
CREATE TABLE employee_deductions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    deduction_type_id UUID NOT NULL REFERENCES deduction_types(id) ON DELETE CASCADE,
    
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
    assigned_by UUID REFERENCES users(id),
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    removed_by UUID REFERENCES users(id),
    removed_at TIMESTAMP,
    removal_reason TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    UNIQUE(employee_id, deduction_type_id),
    CHECK (original_amount > 0),
    CHECK (remaining_balance >= 0),
    CHECK (monthly_deduction > 0),
    CHECK (remaining_balance <= original_amount),
    CHECK (is_active = FALSE OR removed_at IS NULL)
);
```

### Table: deduction_payments
```sql
CREATE TABLE deduction_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_deduction_id UUID NOT NULL REFERENCES employee_deductions(id) ON DELETE CASCADE,
    payroll_period_id UUID REFERENCES payroll_periods(id),
    
    -- Payment Details
    payment_amount DECIMAL(10,2) NOT NULL,
    payment_date DATE NOT NULL,
    remaining_balance_after DECIMAL(12,2) NOT NULL,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Constraints
    CHECK (payment_amount > 0),
    CHECK (remaining_balance_after >= 0)
);
```

## Deduction Categories Management

### GIS Loans (Government Insurance System)
- **CONSOL**: Consolidated loan deductions
- **EML**: Emergency loan deductions
- **EAL**: Educational assistance loan deductions
- **Policy**: Policy loan deductions
- **Opt Life**: Optional life insurance loan deductions
- **HELP**: Health emergency loan program deductions
- **GFAL**: Government financial assistance loan deductions
- **MPL**: Multi-purpose loan deductions
- **CPL**: Calamity loan deductions

### HDMF Loans (Home Development Mutual Fund)
- **MPL**: Multi-purpose loan deductions
- **CAL**: Calamity loan deductions
- **MP2**: Modified Pag-IBIG 2 loan deductions

### Bank Loans
- **LBP**: Land Bank of the Philippines loan deductions
- **DBP**: Development Bank of the Philippines loan deductions
- **CSB**: City Savings Bank loan deductions
- **LMPC**: Local Multipurpose Cooperative loan deductions
- **UCPB**: United Coconut Planters Bank loan deductions

### Custom Loans
- **HR Defined**: Additional loan types created by HR
- **Flexible Categories**: HR can create new categories as needed
- **Custom Names**: HR can define custom loan names and descriptions

## Deduction Management Process

### 1. Deduction Type Creation
- **HR Action**: HR creates new deduction type with name, description, and category
- **Category Assignment**: Deduction assigned to appropriate category
- **Status Control**: HR can activate/deactivate deduction types
- **Flexible Addition**: HR can add more deduction types as needed

### 2. Employee Deduction Assignment
- **Individual Assignment**: HR assigns deductions to specific employees
- **Loan Details**: HR enters original amount, remaining balance, and monthly deduction
- **Start Date**: HR sets loan start date
- **No Approval Required**: No management approval needed for assignment

### 3. Deduction Modification
- **Amount Changes**: HR can modify monthly deduction amounts
- **Balance Updates**: HR can update remaining balance
- **Early Payment**: Employees can request higher monthly deductions
- **Loan Terms**: HR can modify loan terms as needed

### 4. Deduction Removal
- **Individual Removal**: HR can remove deductions from individual employees
- **Completion**: Deductions automatically end when loan is fully paid
- **Reason Tracking**: HR can provide reason for removal
- **No Defaults**: No automatic loan defaults or penalties

## Loan Tracking and Management

### Loan Balance Tracking
- **Original Amount**: Total loan amount when assigned
- **Remaining Balance**: Current outstanding balance
- **Monthly Deduction**: Fixed amount deducted monthly
- **Balance Updates**: Balance updated after each payment

### Payment History
- **Payment Records**: Track each monthly deduction payment
- **Balance Tracking**: Monitor remaining balance after each payment
- **Payroll Integration**: Link payments to payroll periods
- **Audit Trail**: Complete payment history for each loan

### Loan Status Management
- **Active Loans**: Currently being deducted
- **Completed Loans**: Fully paid off
- **Inactive Loans**: Temporarily suspended
- **No Default Status**: No automatic default handling

## Employee Loan Management

### Multiple Loans
- **Simultaneous Loans**: Employees can have multiple loans at once
- **No Limits**: No restrictions on number of loans per employee
- **Individual Tracking**: Each loan tracked separately
- **Combined Deductions**: All active loans deducted from salary

### Loan Assignment Process
- **External Availment**: Employees avail loans outside the system
- **HR Assignment**: HR assigns deductions after loan approval
- **Balance Entry**: HR enters original amount and remaining balance
- **Monthly Setup**: HR sets monthly deduction amount

### Loan Modification
- **Amount Changes**: HR can modify monthly deduction amounts
- **Early Payment**: Employees can request higher deductions
- **Balance Updates**: HR can update remaining balance
- **Term Changes**: HR can modify loan terms

## Deduction Calculation

### Monthly Deduction
- **Fixed Amount**: Same amount deducted monthly until paid
- **No Interest**: No interest calculation required
- **Balance Reduction**: Monthly deduction reduces remaining balance
- **Completion**: Deduction ends when balance reaches zero

### Early Payment Options
- **Higher Deductions**: Employees can request higher monthly amounts
- **HR Approval**: HR must approve higher deduction amounts
- **Balance Tracking**: System tracks updated balance after higher payments
- **Faster Completion**: Higher deductions lead to faster loan completion

### Payroll Integration
- **Monthly Deductions**: Applied every payroll period during payroll generation
- **Balance Updates**: Loan balances updated after each payroll payment
- **Individual Deductions**: HR can modify individual employee deductions before payroll processing
- **Payroll Calculation**: Deductions automatically included in payroll calculations
- **Paystub Display**: Deductions shown on employee paystubs with category breakdown

## Deduction Categories Examples

### Example 1: GIS CONSOL Loan
- **Category**: GIS Loans
- **Type**: CONSOL (Consolidated Loan)
- **Employee**: John Doe
- **Original Amount**: ₱50,000
- **Monthly Deduction**: ₱2,500
- **Remaining Balance**: ₱47,500

### Example 2: HDMF MPL Loan
- **Category**: HDMF Loans
- **Type**: MPL (Multi-Purpose Loan)
- **Employee**: Jane Smith
- **Original Amount**: ₱100,000
- **Monthly Deduction**: ₱5,000
- **Remaining Balance**: ₱95,000

### Example 3: Bank LBP Loan
- **Category**: Bank Loans
- **Type**: LBP (Land Bank of the Philippines)
- **Employee**: Mike Johnson
- **Original Amount**: ₱75,000
- **Monthly Deduction**: ₱3,750
- **Remaining Balance**: ₱71,250

## Key Features

### Deduction Type Management:
- **HR Control**: Complete control over deduction types and categories
- **Category Organization**: Deductions grouped by categories
- **Flexible Addition**: HR can add new deduction types
- **Status Control**: Active/inactive deduction management

### Employee Deduction Assignment:
- **Individual Assignment**: Deductions assigned to specific employees
- **Loan Tracking**: Complete loan balance and payment tracking
- **Variable Amounts**: Different amounts per employee
- **Multiple Loans**: Support for multiple simultaneous loans

### Integration:
- **Payroll Integration**: Seamless integration with payroll system
- **Balance Tracking**: Automatic balance updates after payments
- **Payment History**: Complete payment tracking
- **Audit Trail**: Full audit trail of all deduction activities

### Data Management:
- **Loan Tracking**: Original amount and remaining balance tracking
- **Payment Records**: Individual payment history
- **Status Management**: Active, completed, and inactive loan status
- **Balance Updates**: Automatic balance updates after payments

## Reporting Capabilities

### Employee Deduction Summary
- **Individual Report**: Shows all deductions for specific employee
- **Active Deductions**: Currently active deductions
- **Loan Balances**: Remaining balance for each loan
- **Payment History**: Complete payment history

### Deduction Costs Report
- **Total Deductions**: Total deductions by type
- **Employee Costs**: Deduction costs by employee
- **Category Analysis**: Deduction costs by category
- **Trend Analysis**: Deduction trends over time

### Loan Management Report
- **Active Loans**: All active loans across employees
- **Completed Loans**: Recently completed loans
- **Balance Analysis**: Loan balance distribution
- **Payment Analysis**: Payment patterns and trends

### Paystub Integration
- **Deduction Display**: Deductions shown on employee paystubs
- **Detailed Breakdown**: Individual deduction amounts
- **Total Deductions**: Sum of all deductions for period
- **Balance Information**: Remaining loan balances

This documentation provides the foundation for implementing a comprehensive deductions management system that handles all aspects of employee loan deductions, from assignment to completion.
