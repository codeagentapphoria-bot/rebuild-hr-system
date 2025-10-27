-- Migration: Create notifications table
-- Description: Creates notifications table for system-wide notifications

-- Create notifications table
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Notification Details
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'leave_request', 'time_correction', 'payroll', 'system', 'info', 'success', 'warning', 'error'
    
    -- Related Entity (optional)
    related_entity_type VARCHAR(50), -- 'leave_request', 'time_correction_request', 'payroll_record', etc.
    related_entity_id UUID,
    
    -- Status
    is_read BOOLEAN DEFAULT FALSE,
    is_important BOOLEAN DEFAULT FALSE, -- For urgent notifications
    
    -- Action (optional)
    action_url VARCHAR(500), -- URL to navigate to when clicked
    action_text VARCHAR(100), -- Text for action button
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP,
    
    -- Constraints
    CHECK (type IN ('leave_request', 'time_correction', 'payroll', 'system', 'info', 'success', 'warning', 'error')),
    CHECK (related_entity_type IN ('leave_request', 'time_correction_request', 'payroll_record', 'employee', 'department') OR related_entity_type IS NULL)
);

-- Create indexes for performance
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- Add comments
COMMENT ON TABLE notifications IS 'System notifications for users';
COMMENT ON COLUMN notifications.type IS 'Type of notification: leave_request, time_correction, payroll, system, info, success, warning, error';
COMMENT ON COLUMN notifications.related_entity_type IS 'Type of related entity for context';
COMMENT ON COLUMN notifications.related_entity_id IS 'ID of related entity for context';
COMMENT ON COLUMN notifications.is_important IS 'Whether this is an important/urgent notification';
COMMENT ON COLUMN notifications.action_url IS 'URL to navigate to when notification is clicked';
COMMENT ON COLUMN notifications.action_text IS 'Text for action button (e.g., "View Request", "Approve")';
