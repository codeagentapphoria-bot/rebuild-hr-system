-- Migration: Add multiple captured images to attendance_records table
-- This migration adds separate captured image fields for each attendance session:
-- - morning_login_captured_image: Image captured during morning clock in
-- - morning_logout_captured_image: Image captured during morning clock out
-- - afternoon_login_captured_image: Image captured during afternoon clock in
-- - afternoon_logout_captured_image: Image captured during afternoon clock out

-- Add captured image fields for each attendance session
ALTER TABLE attendance_records 
ADD COLUMN IF NOT EXISTS morning_login_captured_image TEXT,
ADD COLUMN IF NOT EXISTS morning_logout_captured_image TEXT,
ADD COLUMN IF NOT EXISTS afternoon_login_captured_image TEXT,
ADD COLUMN IF NOT EXISTS afternoon_logout_captured_image TEXT;

-- Add comments for documentation
COMMENT ON COLUMN attendance_records.morning_login_captured_image IS 'Base64 encoded image or file path of captured morning login photo';
COMMENT ON COLUMN attendance_records.morning_logout_captured_image IS 'Base64 encoded image or file path of captured morning logout photo';
COMMENT ON COLUMN attendance_records.afternoon_login_captured_image IS 'Base64 encoded image or file path of captured afternoon login photo';
COMMENT ON COLUMN attendance_records.afternoon_logout_captured_image IS 'Base64 encoded image or file path of captured afternoon logout photo';

-- Drop the old single captured_image column since we now have separate fields
ALTER TABLE attendance_records DROP COLUMN IF EXISTS captured_image;
