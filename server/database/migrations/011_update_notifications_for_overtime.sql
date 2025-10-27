-- Migration: Update notifications table to support overtime requests
-- Created: 2025-10-27
-- Description: Add overtime_request support to notifications table

-- Drop the old CHECK constraint on type
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;

-- Add new CHECK constraint that includes overtime_request
ALTER TABLE notifications 
ADD CONSTRAINT notifications_type_check 
CHECK (type IN ('leave_request', 'overtime_request', 'time_correction', 'payroll', 'system', 'info', 'success', 'warning', 'error'));

-- Drop the old CHECK constraint on related_entity_type
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_related_entity_type_check;

-- Add new CHECK constraint that includes overtime_request
ALTER TABLE notifications 
ADD CONSTRAINT notifications_related_entity_type_check 
CHECK (related_entity_type IN ('leave_request', 'overtime_request', 'time_correction_request', 'payroll_record', 'employee', 'department') OR related_entity_type IS NULL);

-- Update comments
COMMENT ON COLUMN notifications.type IS 'Type of notification: leave_request, overtime_request, time_correction, payroll, system, info, success, warning, error';
COMMENT ON COLUMN notifications.related_entity_type IS 'Type of related entity for context: leave_request, overtime_request, time_correction_request, payroll_record, employee, department';
