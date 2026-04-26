# Gift City Tracker — Backend Setup Guide

## Step 1: Install Supabase client

```bash
npm install @supabase/supabase-js
```

## Step 2: Create Supabase project

1. Go to https://supabase.com and create a free account
2. Click "New project" → give it a name like "gift-city-tracker"
3. Choose a region close to India (Singapore or Mumbai)
4. Set a database password (save it somewhere safe)
5. Wait ~2 minutes for the project to spin up

## Step 3: Run the schema

1. In your Supabase project, go to **SQL Editor**
2. Copy the entire contents of `supabase/schema.sql`
3. Paste and click **Run**
4. You'll see all 8 funds seeded automatically

## Step 4: Get your API keys

In your Supabase project go to **Settings → API**:
- Copy **Project URL** → this is `NEXT_PUBLIC_SUPABASE_URL`
- Copy **anon public** key → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Copy **service_role secret** key → this is `SUPABASE_SERVICE_ROLE_KEY`

## Step 5: Set environment variables

Create `.env.local` in your project root:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
ADMIN_PASSWORD=choose-a-strong-password
CRON_SECRET=any-random-string-32-chars
```

**Also add these in Vercel:**
- Go to your Vercel project → Settings → Environment Variables
- Add all 5 variables above

## Step 6: Add to Vercel for cron

The `vercel.json` already has the cron job configured.
Vercel will call `/api/nav-fetch` at 8 PM IST on weekdays.
It sends your CRON_SECRET in the Authorization header automatically.

## Step 7: Deploy

```bash
git add .
git commit -m "add supabase backend + admin dashboard"
git push origin main
```

## Step 8: Use the admin dashboard

Visit `https://your-site.vercel.app/admin`
- Enter your ADMIN_PASSWORD
- Click "Refresh All NAVs Now" to trigger the first NAV fetch
- Funds found on AMFI will auto-update
- GIFT City funds NOT on AMFI will be flagged → enter NAV manually

## About GIFT City ISINs

GIFT City funds are regulated by IFSCA (not SEBI), so they may NOT
appear in the AMFI NAV file. This backend handles that:

| ISIN               | Fund                        | Expected source |
|--------------------|-----------------------------|-----------------|
| INF740KA1RO8       | DSP Global Equity           | Try AMFI first  |
| INF879O01ZZ2       | PPFAS Nasdaq-100            | Try AMFI first  |
| INF879O01ZX6       | PPFAS S&P 500               | Try AMFI first  |
| INF251K01ZH0       | Baroda BNP US Smallcap      | Try AMFI first  |
| INF769K01FO5       | Mirae Global Allocation     | Try AMFI first  |
| INF754K01EJ5       | Edelweiss Greater China     | Try AMFI first  |
| INF179KB1AA1       | HDFC Developed Markets      | Try AMFI first  |
| INF174K01LD3       | Kotak International REIT    | Try AMFI first  |

If a fund shows "Manual entry needed" in the dashboard, the ISIN was not
found in the AMFI database. This is expected for IFSCA-only registrations.
Enter NAV manually from the fund's AMC website or IFSCA portal.

## File structure added

```
├── supabase/
│   └── schema.sql          ← Run this in Supabase SQL editor
├── lib/
│   ├── supabase.js         ← DB client (public + admin)
│   └── navFetcher.js       ← AMFI + mfapi NAV logic
├── pages/
│   ├── api/
│   │   ├── funds.js        ← Public API (replaces data/funds.js)
│   │   ├── nav-fetch.js    ← Cron + manual trigger
│   │   └── admin/
│   │       ├── auth.js     ← Login/logout/session check
│   │       └── funds.js    ← CRUD for fund management
│   └── admin/
│       ├── index.js        ← Admin dashboard
│       └── login.js        ← Login page
├── vercel.json             ← Cron config (updated)
└── .env.local.example      ← Copy → .env.local and fill in
```
