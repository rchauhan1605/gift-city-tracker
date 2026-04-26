-- ============================================================
-- GIFT CITY FUND TRACKER — SUPABASE SCHEMA
-- Run this in your Supabase project's SQL editor
-- ============================================================

-- Enable UUID extension (usually pre-enabled on Supabase)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- TABLE: funds
-- Single source of truth for all fund metadata
-- ============================================================
CREATE TABLE IF NOT EXISTS funds (
  id              uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  slug            text        UNIQUE NOT NULL,
  name            text        NOT NULL,
  amc             text        NOT NULL,
  isin            text        UNIQUE,
  scheme_code     text,                        -- AMFI scheme code (auto-discovered or null)
  status          text        DEFAULT 'OPEN'   CHECK (status IN ('OPEN', 'CLOSED', 'NFO')),
  type            text        DEFAULT 'equity' CHECK (type IN ('equity', 'debt', 'hybrid', 'reit', 'fund_of_funds')),
  currency        text        DEFAULT 'USD',
  min_investment  numeric     DEFAULT 500000,  -- Always ₹5 Lakh (Thefynprint business rule)
  current_nav     numeric,
  nav_date        date,
  nav_source      text        DEFAULT 'manual' CHECK (nav_source IN ('amfi', 'manual')),
  return_1y       numeric,
  return_3y       numeric,
  return_since_inception numeric,
  inception_date  date,
  aum_usd         numeric,
  benchmark       text,
  fund_manager    text,
  description     text,
  highlights      text[],
  risk_level      text        DEFAULT 'Moderate' CHECK (risk_level IN ('Low', 'Moderate', 'High', 'Very High')),
  nfo_opens       date,
  nfo_closes      date,
  is_active       boolean     DEFAULT true,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

-- ============================================================
-- TABLE: nav_history
-- Daily NAV snapshots — powers Recharts area chart on site
-- ============================================================
CREATE TABLE IF NOT EXISTS nav_history (
  id         uuid    DEFAULT gen_random_uuid() PRIMARY KEY,
  fund_id    uuid    REFERENCES funds(id) ON DELETE CASCADE,
  nav_date   date    NOT NULL,
  nav_value  numeric NOT NULL,
  source     text    DEFAULT 'amfi',
  created_at timestamptz DEFAULT now(),
  UNIQUE(fund_id, nav_date)
);

-- ============================================================
-- TABLE: fund_updates
-- Audit log — every change tracked. Good for debugging.
-- ============================================================
CREATE TABLE IF NOT EXISTS fund_updates (
  id          uuid    DEFAULT gen_random_uuid() PRIMARY KEY,
  fund_id     uuid    REFERENCES funds(id) ON DELETE CASCADE,
  update_type text    CHECK (update_type IN ('nav_auto', 'nav_manual', 'status_change', 'fund_added', 'fund_edited')),
  old_value   jsonb,
  new_value   jsonb,
  updated_by  text    DEFAULT 'system',
  notes       text,
  created_at  timestamptz DEFAULT now()
);

-- ============================================================
-- INDEXES — speeds up common queries on the public site
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_funds_slug    ON funds(slug);
CREATE INDEX IF NOT EXISTS idx_funds_status  ON funds(status);
CREATE INDEX IF NOT EXISTS idx_funds_isin    ON funds(isin);
CREATE INDEX IF NOT EXISTS idx_nav_fund_date ON nav_history(fund_id, nav_date DESC);

-- ============================================================
-- TRIGGER: auto-update updated_at on any funds row change
-- ============================================================
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_funds_updated_at ON funds;
CREATE TRIGGER trg_funds_updated_at
  BEFORE UPDATE ON funds
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- Public reads are allowed. Writes require service role key.
-- ============================================================
ALTER TABLE funds        ENABLE ROW LEVEL SECURITY;
ALTER TABLE nav_history  ENABLE ROW LEVEL SECURITY;
ALTER TABLE fund_updates ENABLE ROW LEVEL SECURITY;

-- Public can read active funds
CREATE POLICY "Public read funds"
  ON funds FOR SELECT
  USING (is_active = true);

-- Public can read nav_history for active funds
CREATE POLICY "Public read nav_history"
  ON nav_history FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM funds WHERE id = nav_history.fund_id AND is_active = true)
  );

-- All writes go through service role key (your API routes use this)
-- No anon write policies — only service_role bypasses RLS

-- ============================================================
-- SEED: 8 GIFT CITY FUNDS (initial data)
-- ============================================================
INSERT INTO funds (slug, name, amc, isin, status, type, current_nav, return_1y, nav_date, risk_level, description) VALUES
(
  'dsp-global-equity',
  'DSP Global Equity Fund',
  'DSP Mutual Fund',
  'INF740KA1RO8',
  'OPEN',
  'equity',
  11.24,
  14.2,
  CURRENT_DATE,
  'High',
  'Diversified global equity exposure across developed and emerging markets through GIFT City IFSC structure.'
),
(
  'ppfas-nasdaq-100',
  'PPFAS Nasdaq-100 ETF FoF',
  'PPFAS Mutual Fund',
  'INF879O01ZZ2',
  'OPEN',
  'fund_of_funds',
  14.87,
  22.6,
  CURRENT_DATE,
  'Very High',
  'Tracks the Nasdaq-100 index giving Indian investors direct exposure to top US tech companies via GIFT City.'
),
(
  'ppfas-sp500',
  'PPFAS S&P 500 ETF FoF',
  'PPFAS Mutual Fund',
  'INF879O01ZX6',
  'OPEN',
  'fund_of_funds',
  12.34,
  18.4,
  CURRENT_DATE,
  'High',
  'Passive exposure to 500 largest US companies through the GIFT City IFSC route. No LRS limit.'
),
(
  'baroda-bnp-us-smallcap',
  'Baroda BNP Paribas US Smallcap Fund',
  'Baroda BNP Paribas Mutual Fund',
  'INF251K01ZH0',
  'OPEN',
  'equity',
  10.82,
  NULL,
  CURRENT_DATE,
  'Very High',
  'Access to high-growth US small-cap universe through GIFT City. Higher risk, higher potential returns.'
),
(
  'mirae-global-allocation',
  'Mirae Asset Global Allocation Fund',
  'Mirae Asset Mutual Fund',
  'INF769K01FO5',
  'OPEN',
  'hybrid',
  11.65,
  11.2,
  CURRENT_DATE,
  'Moderate',
  'Multi-asset global allocation fund offering diversification across equity, debt and gold via GIFT City.'
),
(
  'edelweiss-greater-china',
  'Edelweiss Greater China Equity Off-shore Fund',
  'Edelweiss Mutual Fund',
  'INF754K01EJ5',
  'OPEN',
  'equity',
  9.87,
  15.8,
  CURRENT_DATE,
  'Very High',
  'Focused exposure to China, Hong Kong and Taiwan equity markets through GIFT City IFSC structure.'
),
(
  'hdfc-developed-markets',
  'HDFC Developed World Indexes Fund of Funds',
  'HDFC Mutual Fund',
  'INF179KB1AA1',
  'OPEN',
  'fund_of_funds',
  NULL,
  NULL,
  NULL,
  'High',
  'Passive exposure to developed world equity indexes across US, Europe and Japan via GIFT City.'
),
(
  'kotak-international-reit',
  'Kotak International REIT Fund of Funds',
  'Kotak Mahindra Mutual Fund',
  'INF174K01LD3',
  'CLOSED',
  'reit',
  10.45,
  9.6,
  CURRENT_DATE,
  'Moderate',
  'Invests in global REITs providing real estate exposure across USA, Singapore and Europe. AUM limit reached.'
)
ON CONFLICT (slug) DO NOTHING;
