-- Migration: Add cancelled status to leaves table
-- This allows employees to cancel their own leave requests

-- Add cancelled status to the leave_status_enum
ALTER TYPE leave_status_enum ADD VALUE IF NOT EXISTS 'cancelled';

-- Add cancelled_by and cancelled_at fields for audit trail
ALTER TABLE leaves 
ADD COLUMN IF NOT EXISTS cancelled_by UUID,
ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP;

-- Add foreign key constraint for cancelled_by
ALTER TABLE leaves 
ADD CONSTRAINT fk_leaves_cancelled_by 
FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL;

-- Add index for cancelled status
CREATE INDEX IF NOT EXISTS idx_leaves_cancelled_status 
ON leaves(status) WHERE status = 'cancelled';
