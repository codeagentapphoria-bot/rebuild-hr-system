-- ===========================================
-- Migration: Add Soft Delete Fields to employee_leave_balances
-- ===========================================
-- Created: 2025-01-25
-- Description: Adds soft delete functionality to employee_leave_balances table
-- Version: 1.0.1

-- Add soft delete fields to employee_leave_balances table
ALTER TABLE employee_leave_balances 
ADD COLUMN is_active BOOLEAN DEFAULT TRUE,
ADD COLUMN deleted_by UUID,
ADD COLUMN deleted_at TIMESTAMP,
ADD COLUMN deletion_reason TEXT,
ADD COLUMN reactivated_by UUID,
ADD COLUMN reactivated_at TIMESTAMP;

-- Add foreign key constraints for soft delete fields
ALTER TABLE employee_leave_balances 
ADD CONSTRAINT fk_employee_leave_balances_deleted_by 
FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL,
ADD CONSTRAINT fk_employee_leave_balances_reactivated_by 
FOREIGN KEY (reactivated_by) REFERENCES users(id) ON DELETE SET NULL;

-- Add check constraint for data integrity
ALTER TABLE employee_leave_balances 
ADD CONSTRAINT check_employee_leave_balances_soft_delete 
CHECK (is_active = FALSE OR (deleted_at IS NULL AND deleted_by IS NULL));

-- Update existing records to be active by default
UPDATE employee_leave_balances SET is_active = TRUE WHERE is_active IS NULL;

