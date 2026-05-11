-- supabase/leads_table.sql
-- Lead capture table — email OTP via Resend.com
--
-- Primary identifier: email (required, unique)
-- Phone: optional, stored for future WhatsApp campaigns
-- Name:  optional, personalises OTP email

-- ── CREATE (fresh install) ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leads (
  id               UUID          DEFAULT gen_random_uuid() PRIMARY KEY,
  email            VARCHAR(255)  NOT NULL UNIQUE,
  name             VARCHAR(255),
  phone            VARCHAR(15),                     -- optional, future WhatsApp
  verified         BOOLEAN       DEFAULT false,
  otp              VARCHAR(6),
  otp_expires_at   TIMESTAMP,
  otp_attempts     INTEGER       DEFAULT 0,
  otp_last_attempt TIMESTAMP,
  source           VARCHAR(100)  DEFAULT 'website',
  created_at       TIMESTAMP     DEFAULT now(),
  last_seen_at     TIMESTAMP     DEFAULT now(),
  visit_count      INTEGER       DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);

-- ── MIGRATION (run if table already exists with old phone-first schema) ───────
-- Run each statement individually in Supabase SQL editor if needed.

-- 1. Make phone nullable (was NOT NULL in old schema)
ALTER TABLE leads ALTER COLUMN phone DROP NOT NULL;

-- 2. Drop old UNIQUE constraint on phone
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_phone_key;
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_phone_unique;

-- 3. Make email NOT NULL and add UNIQUE constraint
ALTER TABLE leads ALTER COLUMN email SET NOT NULL;
ALTER TABLE leads ADD CONSTRAINT IF NOT EXISTS leads_email_unique UNIQUE (email);

-- 4. Add email index if not present
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
