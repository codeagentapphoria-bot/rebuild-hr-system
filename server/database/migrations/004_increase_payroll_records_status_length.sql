-- ===========================================
-- Migration: Increase payroll_records.status column length
-- ===========================================
-- Version: 1.3.1
-- Date: 2025-10-26
-- Description: Increase payroll_records.status from VARCHAR(20) to VARCHAR(30)
--              to accommodate longer status values like 'approved_by_department'
-- ===========================================

-- Increase the status column length to accommodate longer status values
ALTER TABLE payroll_records ALTER COLUMN status TYPE VARCHAR(30);

-- Update the check constraint to include the new status values
ALTER TABLE payroll_records DROP CONSTRAINT IF EXISTS payroll_records_status_check;
ALTER TABLE payroll_records ADD CONSTRAINT payroll_records_status_check 
    CHECK (status IN ('pending', 'approved_by_department', 'approved_by_hr', 'distributed'));

-- Log the migration
INSERT INTO schema_versions (version, description) VALUES 
('1.3.1', 'Increased payroll_records.status column length to VARCHAR(30) for payroll workflow improvements')
ON CONFLICT (version) DO UPDATE SET 
    description = EXCLUDED.description,
    applied_at = CURRENT_TIMESTAMP;
