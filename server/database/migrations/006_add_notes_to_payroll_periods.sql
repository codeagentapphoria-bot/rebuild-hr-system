-- Migration: Add notes field to payroll_periods
-- Created: 2025-01-15
-- Description: Add notes field to store multi-department HR review requests and comments

-- Add notes column to payroll_periods table
ALTER TABLE payroll_periods 
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Add comment to column
COMMENT ON COLUMN payroll_periods.notes IS 'Notes for payroll period, including multi-department review requests and comments from department heads';
