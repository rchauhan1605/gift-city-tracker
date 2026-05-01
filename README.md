# GIFT City Outbound Fund Tracker

Built for Thefynprint by your product intern. Designed to replace the manual Excel-based tracker with an automated, SEO-optimized, Vercel-hosted solution.

---

## 🚀 Deploy to Vercel in 5 Minutes

### Step 1: Install dependencies
```bash
npm install
```

### Step 2: Run locally to test
```bash
npm run dev
# Open http://localhost:3000
```

### Step 3: Deploy to Vercel
```bash
# Install Vercel CLI if not already
npm i -g vercel

# Deploy
vercel

# For production
vercel --prod
```

Or: Push to GitHub → Import in Vercel dashboard → Auto-deploys on every push.

---

## 📊 How to Update Fund Data

### Manual Update (for now)
Edit `data/funds.js` — update the `nav`, `navDate`, and `returns` fields.

### Automatic (once ISINs are confirmed)
The `/api/funds?action=refresh` endpoint auto-fetches from AMFI.
The `vercel.json` cron job runs it every weekday at 8 PM IST automatically.

---

## 📁 Project Structure

```
gift-city-tracker/
├── data/
│   └── funds.js          ← ALL fund data lives here. Edit this to add/update funds.
├── pages/
│   ├── index.js          ← Main tracker page (/)
│   ├── fund/[slug].js    ← Individual fund pages (/fund/dsp-global-equity)
│   └── api/
│       └── funds.js      ← API + AMFI auto-fetch logic
├── components/
│   ├── Header.js
│   ├── FundCard.js
│   ├── FilterBar.js
│   └── ConsultCTA.js
├── styles/
│   └── globals.css
└── vercel.json           ← Cron job config
```

---

## ➕ Adding a New Fund

In `data/funds.js`, add a new object to the `funds` array:

```js
{
  id: "unique-fund-id",           // URL-friendly ID
  name: "Full Fund Name",
  shortName: "Short Name",
  amc: "AMC Name",
  type: "Equity",                 // Equity | Multi-Asset | Real Estate | Debt
  subtype: "Global Diversified",
  currency: "USD",
  nav: 10.00,
  navDate: "2025-08-01",
  status: "open",                 // open | nfo | closed | upcoming
  minInvestment: 500000,
  isin: "INF...",                 // For auto AMFI fetch
  returns: { "1M": 2.3, "3M": 5.1, "6M": 8.7, "1Y": 14.2, "SI": 12.8 },
  inceptionDate: "2023-06-15",
  aum: 245,
  expenseRatio: 0.75,
  benchmark: "MSCI World Index",
  description: "Fund description...",
  highlights: ["Highlight 1", "Highlight 2"],
  risk: "High",                   // Low | Moderate | Moderate-High | High | Very High
  navHistory: [
    { date: "2024-08", nav: 9.45 },  // Monthly NAV for chart
    // ...
  ],
  consultUrl: "https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment",
}
```

---

## 🔍 SEO Features Built In

- **Static pages** for each fund (Google can index them)
- **Schema.org structured data** on every page
- **FAQ section** for long-tail keywords
- **Meta titles & descriptions** optimized for "GIFT City fund tracker" searches
- **Canonical URLs** set correctly
- **No JavaScript required** to see fund data (unlike current site)

---

## 📱 Design Decisions

- **Large text (17px base)** for 45+ audience readability
- **High contrast** navy/gold color scheme
- **Simple navigation** — no complex menus
- **Card layout** — scannable at a glance
- **CTAs throughout** — drives consultation bookings

---

## ⚠️ Important Notes

1. NAV data in `funds.js` is sample/estimated. Update with real data from your business team.
2. Returns are illustrative. Replace with verified data before going live.
3. ISINs need verification — the AMFI auto-fetch won't work without correct ISINs.
4. Add disclaimer on live site: "Past performance does not guarantee future results."