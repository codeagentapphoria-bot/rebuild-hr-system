-- Migration: Add department_head_notes to payroll_records and update status constraint
-- Created: 2025-01-15
-- Description: Add department_head_notes column and update status to support hr_review_requested status

-- Add department_head_notes column to payroll_records table
ALTER TABLE payroll_records 
ADD COLUMN IF NOT EXISTS department_head_notes TEXT;

-- Update the status constraint to include 'hr_review_requested' status
ALTER TABLE payroll_records 
DROP CONSTRAINT IF EXISTS payroll_records_status_check;

ALTER TABLE payroll_records 
ADD CONSTRAINT payroll_records_status_check 
CHECK (status IN ('pending', 'approved_by_department', 'approved_by_hr', 'hr_review_requested', 'distributed'));

-- Add comment to column
COMMENT ON COLUMN payroll_records.department_head_notes IS 'Comments or notes from department head when requesting HR review or approving payroll';
