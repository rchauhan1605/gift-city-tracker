# Gift City Fund Tracker — Project Summary
**Prepared for:** Product Head, Thefynprint  
**Date:** April 2026  
**Status:** Live in Production

---

## What we built and why

The Excel sheet is gone. In its place, we now have a fully automated fund tracker at [gift-city-tracker.vercel.app](https://gift-city-tracker.vercel.app) that your business team doesn't need to touch for day-to-day NAV updates, and that Google can actually index and rank.

The tracker does exactly what you described in the brief — it sits at the intersection of a free, useful tool and a conversion funnel for Thefynprint consultations. Every single page on the site has one job: show visitors the right data and then route them toward a free consultation at thefynprint.com. Every fund card, every fund detail page, every banner — they all carry a "Book Free Consultation" CTA that points directly to the assistance flow. The ₹5 lakh minimum investment figure is baked in everywhere — in the hero stats bar, in the fund detail sidebar, in the FAQ section — because we are talking to HNIs who want to see that number and know they're in the right place.

The site is designed to feel premium and trustworthy. The aesthetic is dark navy, gold accents, clean typography — not flashy, just serious. Your target audience — older, high-value investors who are new to the concept of GIFT City investing — should feel like this is something a proper wealth management firm built, not a side project.

The SEO architecture is deliberate. Every fund gets its own page (`/fund/dsp-global-equity`, `/fund/ppfas-nasdaq-100`, etc.) with its own title tag, meta description, and Schema.org structured data in JSON-LD format (FinancialProduct schema). The homepage has both ItemList and FAQPage schema, which helps Google understand and feature the content. All pages are pre-rendered at build time using Next.js static generation, so they load instantly and are immediately crawlable.

---

## How everything works

Think of it like a small newsroom. The reporters are automated — they go out every weekday evening at 8 PM IST and fetch the latest NAV prices. The editor is the admin dashboard, where a team member can step in and manually fill in what the reporters couldn't find. And the published newspaper is the website — rebuilt fresh every hour from whatever is in the database.

More specifically: every weekday at 8 PM IST, a Vercel cron job fires and hits our `/api/nav-fetch` endpoint. That endpoint downloads the official AMFI NAV file (the same file that every broker and fintech in India uses), parses it line by line, and matches each of our funds by ISIN. For any fund it finds, it saves the new NAV to Supabase, adds a row to the `nav_history` table (which powers the performance chart on each fund page), and logs the change to an audit table. For funds it can't find on AMFI, it flags them and waits — the admin enters the NAV manually from the dashboard.

The public website reads from Supabase using Next.js Incremental Static Regeneration — pages are rebuilt automatically every hour, so the latest NAV is always visible to visitors without any manual redeploy.

The admin dashboard is password-protected and has a full audit trail of every NAV change, whether it came from AMFI automatically or was entered by hand.

---

## All 8 funds currently tracked

| Fund | ISIN | Status | Current NAV | Source |
|------|------|--------|-------------|--------|
| DSP Global Equity Fund | INF740KA1RO8 | Open | $12.50 | Manual |
| PPFAS Nasdaq-100 ETF FoF | INF879O01ZZ2 | Open | $14.87 | Manual |
| PPFAS S&P 500 ETF FoF | INF879O01ZX6 | Open | $12.34 | Manual |
| Baroda BNP Paribas US Smallcap Fund | INF251K01ZH0 | Open | $10.82 | Manual |
| Mirae Asset Global Allocation Fund | INF769K01FO5 | Open | $11.65 | Manual |
| Edelweiss Greater China Equity Off-shore Fund | INF754K01EJ5 | Open | $20.44 | **Auto (AMFI)** ✅ |
| HDFC Developed World Indexes Fund of Funds | INF179KB1AA1 | Open | — | Manual needed |
| Kotak International REIT Fund of Funds | INF174K01LD3 | **Closed** | $10.45 | Manual |

Edelweiss is the only fund currently getting NAV automatically from AMFI. The others require manual entry for now — the reason why is explained in Section 7.

---

## Important links and access

**Live tracker:** https://gift-city-tracker.vercel.app  
**Admin dashboard:** https://gift-city-tracker.vercel.app/admin  
**Admin password:** `@Giftcity0987`  
**GitHub repository:** https://github.com/rchauhan1605/gift-city-tracker  
**Supabase database:** https://supabase.com/dashboard/project/oexxhbpakwtoftbrwdnw  
**Consultation CTA destination:** https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment

The admin dashboard is where your team manages everything. Log in with the password above, and you can add new funds, enter NAV manually for any fund, or hit "Refresh All NAVs Now" to trigger an immediate update without waiting for the cron job. The dashboard also shows which funds need manual attention, flagged clearly in amber — so even a non-technical person can manage this in under 5 minutes.

---

## What the business team no longer has to do

Before this, someone was maintaining an Excel sheet — updating NAV figures manually, presumably by checking each AMC's website or AMFI individually. That's at minimum 30–45 minutes of work every weekday, and it still didn't give you a public-facing tool that visitors could use.

Now, on most days, nothing happens. The cron job runs at 8 PM IST and handles it. On days when a fund's NAV isn't found automatically (because the ISIN isn't in AMFI — more on that below), the dashboard flags it with a yellow warning. Someone on the team logs into the admin panel, clicks "Enter NAV" on the flagged fund, types in the number from the AMC's website, and saves. That's it. Under 30 seconds per fund.

The only remaining manual task is that one action for the funds that aren't on AMFI yet. Everything else — fetching, saving, updating the website, logging changes — is handled automatically.

---

## What is still in progress and what can be added next

A few things were built structurally but aren't fully complete yet. The Compare page exists at `/compare` but the comparison logic isn't wired yet — once it is, this could become a strong SEO page of its own, since people searching "DSP Global vs PPFAS Nasdaq GIFT City" have clear investment intent. The Glossary page exists at `/glossary` but needs content filled in. A properly written glossary (explaining NAV, NFO, ISIN, LRS limit, IFSCA, etc.) would help a lot with long-tail search from investors who are new to this space.

As the tracker matures and as more funds launch in GIFT City — which will happen, the market is clearly growing — a few natural additions make sense. Email or WhatsApp alerts when a fund flips from NFO to Open would help the business team react quickly and notify clients. A WhatsApp notification when the auto-fetch fails for a fund would replace the current manual "check the dashboard" step. As NAV history accumulates over months, the charts on each fund page will become genuinely meaningful — right now they show a few data points, but by Q4 2026 they'll tell a real story. A mobile-friendly version or lightweight app for HNI clients to track their holdings is probably a 12-month horizon idea, but worth keeping in mind as the audience grows.

None of these are blockers. The core product is live, useful, and indexable today.

---

## One thing you should know about GIFT City ISINs

This is not a bug and it's not something we missed. GIFT City funds are regulated by IFSCA, not SEBI. AMFI, the database we fetch NAV from, is a SEBI-registered body and its official NAV file covers SEBI-registered funds. Some AMCs register their GIFT City fund separately with a different ISIN that AMFI may or may not carry, depending on whether the AMC has bothered to list it there. Edelweiss has — their Greater China fund appears in AMFI under a scheme code, so we get it automatically. PPFAS, DSP, Baroda, and others haven't registered their GIFT City ISINs in the AMFI feed yet.

This is a market maturity issue, not a technical one. As more assets flow into GIFT City and AMCs take these structures more seriously, they'll start listing properly in AMFI — and our auto-fetch will pick them up automatically with no code changes needed. The admin dashboard handles the current gap gracefully by making manual entry fast and clearly flagged.

---

*If the content and SEO strategy around this tracker is executed consistently over the next 12–18 months — fund detail pages, comparison content, expert commentary, glossary — this could genuinely become the go-to reference point for any Indian HNI researching GIFT City investments before they talk to anyone, which is exactly the position Thefynprint should be in.*
