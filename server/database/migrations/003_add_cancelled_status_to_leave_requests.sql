-- Migration: Add cancelled status to leave_requests table
-- This allows employees to cancel their own leave requests

-- Update the CHECK constraint to include 'cancelled' status
ALTER TABLE leave_requests 
DROP CONSTRAINT IF EXISTS leave_requests_status_check;

ALTER TABLE leave_requests 
ADD CONSTRAINT leave_requests_status_check 
CHECK (status IN ('pending_department_head', 'approved_department_head', 'approved_hr', 'denied_department_head', 'denied_hr', 'cancelled'));

-- Add cancelled_by and cancelled_at fields for audit trail
ALTER TABLE leave_requests 
ADD COLUMN IF NOT EXISTS cancelled_by UUID,
ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP;

-- Add foreign key constraint for cancelled_by
ALTER TABLE leave_requests 
ADD CONSTRAINT fk_leave_requests_cancelled_by 
FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL;

-- Add index for cancelled status
CREATE INDEX IF NOT EXISTS idx_leave_requests_cancelled_status 
ON leave_requests(status) WHERE status = 'cancelled';
