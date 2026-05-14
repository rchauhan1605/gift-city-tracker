# Handover Notes — Gift City Outbound Fund Tracker

**Live:** https://gift-city-tracker.vercel.app  
**Admin:** https://gift-city-tracker.vercel.app/admin  
**GitHub:** https://github.com/rchauhan1605/gift-city-tracker  

---

## Daily Operations (Business Team)

### ① Updating NAV — 5 minutes daily

The AMC fact sheets are published each business day. Update the tracker as follows:

1. Go to https://gift-city-tracker.vercel.app/admin
2. Log in with the admin password
3. Click any fund name
4. Enter the latest NAV from the AMC fact sheet
5. Select today's date
6. Click **Save**
7. Live site updates within **60 seconds** (no manual refresh needed)

Repeat for all 8 funds. Total time: under 5 minutes.

> **Where to find NAV data:**  
> Each AMC publishes a daily fact sheet on their website.  
> DSP → dspim.com | PPFAS → pairakmf.com | Baroda → barodabnpparibas.com  
> Kotak → kotakmf.com | Mirae → miraeassetmf.com | HDFC → hdfcfund.com  
> Edelweiss → edelweissmf.com

---

### ② Adding a New Fund — 2 minutes

When a new GIFT City outbound fund launches:

1. Admin panel → click **Add New Fund**
2. Fill in all fields:
   - Fund name, AMC name, ISIN code
   - Type (Equity / Debt / Hybrid / REIT)
   - Subtype (e.g. US Small Cap, S&P 500)
   - Currency (USD / EUR)
   - Risk level (Low / Moderate / High / Very High)
   - Status (open / nfo / closed / upcoming)
   - NFO close date (if status = nfo)
   - Current NAV or NFO price
3. Click **Save**
4. Fund card appears on the live site immediately
5. **No developer needed**

---

### ③ Viewing and Exporting Leads

All registered users (email-verified via OTP) appear in the leads table:

1. Admin panel → **Leads** tab
2. See name, email, registration date, verification status
3. Click **Export CSV** to download all leads
4. Import the CSV into your email marketing tool (Mailchimp, HubSpot, etc.)

**Use leads for:**
- Monthly NAV update newsletters
- New fund launch announcements
- Consultation follow-up sequences

---

### ④ Sending Fund Notifications — 2 minutes (developer action)

When a fund has significant news (NAV spike, NFO opens, new fund):

Send a POST request to:
```
POST https://gift-city-tracker.vercel.app/api/notifications/send
```

With body:
```json
{
  "type": "nav_change",
  "fund_id": "dsp-global-equity",
  "fund_name": "DSP Global Equity Fund",
  "title": "NAV Updated — +3.2% today",
  "message": "NAV has increased to $12.50, up from $12.11 yesterday."
}
```

This sends an email to **every user who saved that fund** to their wishlist.

Types available: `nav_change` | `new_fund` | `nfo_open`

Use a tool like Postman, Insomnia, or curl to send this request.

---

## What Is Fully Automated

| Process | How |
|---------|-----|
| Deployment | Every GitHub push auto-deploys to Vercel in ~60 seconds |
| Data storage | Supabase stores all NAV, leads, wishlist, notifications permanently |
| OTP email delivery | Resend sends OTP emails instantly |
| Page rebuilds | Vercel ISR rebuilds fund pages within 60 seconds of a NAV update |
| User session | localStorage keeps users logged in across visits |

---

## What Requires Manual Action

| Task | Who | Time |
|------|-----|------|
| Daily NAV entry | Business team | 5 mins/day |
| New fund launch | Business team (admin panel) | 2 mins |
| Sending notifications | Developer or Postman | 2 mins |
| Code changes | Developer | Varies |

---

## Costs — Current State

| Service | Plan | Cost |
|---------|------|------|
| Vercel | Hobby (free) | ₹0 |
| Supabase | Free tier (500MB) | ₹0 |
| Resend | Free tier (3,000 emails/month) | ₹0 |
| Domain | Existing thefynprint.com | ₹0 (shared) |
| **Total** | | **₹0/month** |

---

## When to Upgrade

| Trigger | Action | Cost |
|---------|--------|------|
| Traffic exceeds 100GB/month | Upgrade Vercel to Pro | ~$20/month |
| Database exceeds 500MB | Upgrade Supabase to Pro | $25/month |
| Leads exceed 3,000/month | Upgrade Resend to Starter | $20/month for 50,000 emails |
| Need team admin access | Upgrade any plan | Varies |

**Bottom line:** The free tier is sufficient until the site has significant organic traffic (10,000+ monthly visitors) or 3,000+ registered leads.

---

## Environment Variables

These are stored in Vercel → Project Settings → Environment Variables. Do not commit them to GitHub.

| Variable | Purpose |
|----------|---------|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Public Supabase key (read-only) |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin Supabase key (write access) |
| `RESEND_API_KEY` | Resend email API key |
| `RESEND_FROM_EMAIL` | Sender email (e.g. noreply@thefynprint.com) |
| `RESEND_FROM_NAME` | Sender name (e.g. GIFT City Tracker) |
| `NEXT_PUBLIC_SITE_URL` | Live URL (https://gift-city-tracker.vercel.app) |
| `ADMIN_PASSWORD` | Admin panel login password |

---

## Troubleshooting

### Modal not appearing for new visitors
- Check browser console for errors
- Confirm `LeadCaptureModal` is loaded via dynamic import with `ssr: false` in `_app.js`
- Clear localStorage and wait 25 seconds

### OTP emails not arriving
- Check Resend dashboard for delivery logs
- Verify `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are set correctly in Vercel
- Check spam folder

### Wishlist not saving
- Confirm user completed OTP verification (not just modal dismissal)
- Check Supabase → wishlist table for entries
- Check `/api/wishlist/toggle` logs in Vercel dashboard

### NAV not updating on live site
- ISR has a 30-60 second delay — wait and refresh
- If still stale after 2 minutes, call `/api/revalidate` manually

### Admin panel not accessible
- Check `ADMIN_PASSWORD` env var is set in Vercel
- Ensure you're on the correct URL: `/admin/login`

---

## Support

For technical issues contact the developer.

- **GitHub:** https://github.com/rchauhan1605/gift-city-tracker
- All API routes are in `pages/api/`
- All components are documented with inline comments
- Environment variables are managed in Vercel dashboard

---

## Security Notes

- Admin password is checked server-side only — never exposed to the browser
- Supabase service role key is only used in API routes (never in frontend code)
- OTP codes expire after 10 minutes
- OTP has a 3-attempt limit before lockout
- All wishlist and notification API routes validate `email` input
