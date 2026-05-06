-- CREATE TABLE leads
CREATE TABLE leads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  phone VARCHAR(10) NOT NULL UNIQUE,
  email VARCHAR(255),
  name VARCHAR(255),
  verified BOOLEAN DEFAULT false,
  otp VARCHAR(6),
  otp_expires_at TIMESTAMP,
  otp_attempts INTEGER DEFAULT 0,
  otp_last_attempt TIMESTAMP,
  source VARCHAR(100) DEFAULT 'website',
  created_at TIMESTAMP DEFAULT now(),
  last_seen_at TIMESTAMP DEFAULT now(),
  visit_count INTEGER DEFAULT 1
);

-- Create index on phone for fast lookup
CREATE INDEX idx_leads_phone ON leads(phone);

-- RLS Policies (if needed, but we use Service Role in API)
-- ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
