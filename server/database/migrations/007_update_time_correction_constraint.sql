-- Update time correction requests constraint to allow wider time range
-- The current constraint (08:00-17:00) is too restrictive for time corrections
-- Allow times from 06:00 to 20:00 to accommodate various work schedules

-- Drop the existing constraint
ALTER TABLE time_correction_requests 
DROP CONSTRAINT IF EXISTS time_correction_requests_requested_time_check;

-- Add new constraint with wider time range
ALTER TABLE time_correction_requests 
ADD CONSTRAINT time_correction_requests_requested_time_check 
CHECK (requested_time >= '06:00:00' AND requested_time <= '20:00:00');

-- Add comment for documentation
COMMENT ON CONSTRAINT time_correction_requests_requested_time_check ON time_correction_requests 
IS 'Allows time corrections between 06:00 and 20:00 to accommodate various work schedules';
