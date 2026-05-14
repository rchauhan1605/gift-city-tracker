# Gift City Outbound Fund Tracker

**Live:** https://gift-city-tracker.vercel.app  
**Admin:** https://gift-city-tracker.vercel.app/admin  
**GitHub:** https://github.com/rchauhan1605/gift-city-tracker

---

## What This Is

A fund tracking platform for GIFT City outbound funds built for [Thefynprint](https://thefynprint.com). Serves two purposes:

1. **SEO tool** — ranks for GIFT City fund searches; every fund has its own static, indexable page
2. **Lead capture system** — converts visitors into paid consultation clients via email OTP registration and a consultation CTA on every page

---

## Features

- 8 GIFT City outbound funds tracked with live NAV
- Per-fund performance charts (NAV history via Recharts)
- Filter and sort by status, type, risk, AMC, and returns
- NFO alert banner for new fund offers
- Fund comparison page (side-by-side returns + NAV)
- Glossary page for investor education (SEO)
- **User registration with email OTP verification** (via Resend)
- **Fund wishlist** — heart icon on every card; persists across sessions
- **User sidebar** with watchlist, notifications, and consultation CTA
- **Returning user detection** — welcome pill instead of repeated modal prompts
- **Micro-toast notifications** for wishlist actions
- Admin dashboard — NAV entry, fund management, leads table, audit log, CSV export
- Consultation CTA on every page pointing to the Thefynprint assistance flow
- ISR static pages for SEO (Google indexes each fund page individually)
- Mobile optimised for 45+ HNI audience

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend + API | Next.js 14 (pages router) |
| Database | Supabase (PostgreSQL) |
| Email OTP | Resend |
| Hosting | Vercel (auto-deploy on push) |
| Charts | Recharts |
| Styling | Tailwind CSS + custom globals |
| Real-time data | SWR + Supabase Realtime |

---

## Database Tables

| Table | Purpose |
|-------|---------|
| `funds` | Fund master data — name, AMC, ISIN, NAV, returns, status |
| `nav_history` | Historical NAV entries per fund for charting |
| `leads` | Registered users — name, email, OTP, verified status |
| `wishlist` | Saved funds per user (fund_id + email FK) |
| `notifications` | NAV update and new fund alerts per user |
| `audit_log` | Admin action history with timestamps |

---

## Environment Variables Required

```env
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
RESEND_FROM_EMAIL=
RESEND_FROM_NAME=
NEXT_PUBLIC_SITE_URL=
ADMIN_PASSWORD=
```

Set these in Vercel → Project Settings → Environment Variables.

---

## Local Development

```bash
git clone https://github.com/rchauhan1605/gift-city-tracker
cd gift-city-tracker
npm install
# Create .env.local with all variables above
npm run dev
# Open http://localhost:3000
```

---

## Deploy

Push to `main` branch. Vercel auto-deploys in ~60 seconds.

```bash
git add .
git commit -m "your message"
git push origin main
```

---

## Admin Panel

**URL:** `/admin`  
**Login:** Password stored in `ADMIN_PASSWORD` env var

**Features:**
- Enter daily NAV for each fund
- Add / edit / archive funds
- View all registered leads with email
- Export leads as CSV
- View audit log of all admin actions

---

## Adding a New Fund

1. Log into admin panel → click **Add New Fund**
2. Fill all fields: name, AMC, ISIN, type, subtype, currency, risk, status
3. Save → fund appears on live site within 60 seconds (ISR)
4. No code changes needed

---

## Data Flow

```
Admin enters NAV (admin panel)
  → Supabase stores NAV with timestamp
    → nav_history chart updates automatically
      → Vercel ISR rebuilds pages within 60 seconds
        → Live site shows updated NAV
```

---

## Lead Capture Flow

```
1. New visitor lands on site
2. After 25 seconds → lead capture modal appears (bottom-right)
3. Visitor enters name + email → OTP sent via Resend
4. Visitor verifies OTP → stored in Supabase leads table
5. User can now heart/save funds to their wishlist
6. Returning user sees "Welcome back" pill instead of modal
7. Consultation CTA drives bookings to Thefynprint
```

**Admin exclusion:** The modal is suppressed on all `/admin/*` pages.  
**Dismissal:** If a visitor closes the modal, it will not reappear for 3 days.  
**Re-verification:** Users are prompted to re-verify after 30 days.

---

## Notification System

Send a notification to all users who saved a specific fund:

```bash
POST /api/notifications/send
Content-Type: application/json

{
  "type": "nav_change",
  "fund_id": "dsp-global-equity",
  "fund_name": "DSP Global Equity Fund",
  "title": "NAV Updated",
  "message": "NAV has increased to $12.50 (+2.3%)"
}
```

Supported types: `nav_change` | `new_fund` | `nfo_open`

---

## API Routes

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/funds` | GET | All fund data |
| `/api/leads/send-otp` | POST | Send OTP to email |
| `/api/leads/verify-otp` | POST | Verify OTP, create/update lead |
| `/api/wishlist/get` | GET | Get user's saved funds |
| `/api/wishlist/toggle` | POST | Add/remove a fund from wishlist |
| `/api/notifications/get` | GET | Get user notifications |
| `/api/notifications/mark-read` | POST | Mark notification as read |
| `/api/notifications/send` | POST | Broadcast notification |
| `/api/nav-fetch` | POST | Fetch/store NAV (admin) |
| `/api/admin/funds` | GET/POST | Fund CRUD (admin) |
| `/api/admin/leads` | GET | All leads (admin) |
| `/api/admin/audit` | GET/POST | Audit log (admin) |

---

## CTA URLs

Every "Book Free Consultation" / "Consult Expert" button across the entire codebase points to:

```
https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment
```

---

## Project Structure

```
pages/
  index.js          — Homepage with fund grid + filters
  compare.js        — Side-by-side fund comparison
  glossary.js       — Investment glossary (SEO)
  fund/[slug].js    — Individual fund detail pages (ISR)
  admin/index.js    — Admin dashboard
  admin/login.js    — Admin login
  api/              — All API routes

components/
  Header.js         — Navigation + user avatar + CTA
  FundCard.js       — Fund card with heart icon
  LeadCaptureModal.js — OTP modal + welcome pill
  UserSidebar.js    — Watchlist + notifications drawer
  MicroToast.js     — Toast notification system
  ConsultCTA.js     — Reusable consultation CTA

lib/
  supabaseClient.js — Supabase client (anon)
  supabaseAdmin.js  — Supabase client (service role)
  userIdentity.js   — localStorage helpers (storeUser, getStoredUser)
  dataMapper.js     — Supabase → component data shape

data/
  funds.js          — Static fallback fund data

styles/
  globals.css       — Tailwind base + custom design tokens
```

---

## Known Limitations

- NAV data is entered manually by admin (not scraped automatically)
- Email notifications require a manual API call (not triggered on NAV save)
- No SMS OTP — email only via Resend
- Free tier limits: Resend 3,000 emails/month, Supabase 500MB

---

## Recommended Next Steps

1. **Auto NAV scraping** — scheduled Vercel cron to fetch NAV from AMFI API daily
2. **Automated notifications** — trigger `notifications/send` automatically on NAV update
3. **Google Analytics** — add GA4 for visitor tracking and conversion funnel
4. **WhatsApp OTP** — add WhatsApp as alternative to email OTP for Indian users
5. **Portfolio view** — let users track amount invested + returns over time