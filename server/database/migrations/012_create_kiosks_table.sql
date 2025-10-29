-- Create kiosks table for registering kiosk terminals
CREATE TABLE IF NOT EXISTS kiosks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    location VARCHAR(255),
    api_key VARCHAR(128) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    ip_address VARCHAR(45),
    last_seen_at TIMESTAMP,
    last_ip_address VARCHAR(45),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_kiosks_is_active ON kiosks (is_active);
CREATE INDEX IF NOT EXISTS idx_kiosks_last_seen_at ON kiosks (last_seen_at);

-- Comments
COMMENT ON TABLE kiosks IS 'Registered kiosk terminals allowed to access public kiosk endpoints';
COMMENT ON COLUMN kiosks.api_key IS 'Shared secret for kiosk authentication; treat as sensitive';


