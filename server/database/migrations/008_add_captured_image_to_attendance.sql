-- Add captured image field to attendance_records table
-- This field is needed for the kiosk system to store captured photos

-- Add captured_image field to store base64 encoded image or file path
ALTER TABLE attendance_records 
ADD COLUMN IF NOT EXISTS captured_image TEXT;

-- Add comment for documentation
COMMENT ON COLUMN attendance_records.captured_image IS 'Base64 encoded image or file path of captured attendance photo';
