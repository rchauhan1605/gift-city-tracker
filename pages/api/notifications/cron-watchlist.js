// pages/api/notifications/cron-watchlist.js
// ============================================================
// Daily cron — sends fund update emails to all users with
// saved funds. Runs at 14:00 UTC (7:30 PM IST) on weekdays.
//
// Security: Bearer CRON_SECRET in Authorization header.
// Schema:   wishlist uses lead_id (FK → leads.id)
// ============================================================

import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  // Only allow POST (Vercel cron uses GET, manual curl uses POST)
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // ── Security ────────────────────────────────────────────────
  const authHeader = req.headers['authorization'];
  const secret = process.env.CRON_SECRET;

  if (!secret) {
    console.error('[cron-watchlist] CRON_SECRET not configured');
    return res.status(500).json({ error: 'Server misconfiguration' });
  }

  if (authHeader !== `Bearer ${secret}`) {
    console.warn('[cron-watchlist] Unauthorized attempt blocked');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[cron-watchlist] RESEND_API_KEY not configured');
    return res.status(500).json({ error: 'RESEND_API_KEY not set' });
  }

  try {
    console.log('[cron-watchlist] === DAILY FUND UPDATE CRON STARTED ===');

    // 1. Get all verified leads that have at least one wishlist item
    //    Join: leads → wishlist via lead_id
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('id, email, display_name, name')
      .eq('verified', true);

    if (leadsError) throw leadsError;
    if (!leads || leads.length === 0) {
      return res.status(200).json({ message: 'No verified leads', sent_to: 0 });
    }

    // 2. Get all wishlist items (keyed by lead_id)
    const { data: allWishlist, error: wError } = await supabase
      .from('wishlist')
      .select('lead_id, fund_id, fund_name, last_nav_seen');

    if (wError) throw wError;

    // Build a map: lead_id → [wishlist items]
    const wishlistByLead = {};
    (allWishlist || []).forEach(item => {
      if (!wishlistByLead[item.lead_id]) {
        wishlistByLead[item.lead_id] = [];
      }
      wishlistByLead[item.lead_id].push(item);
    });

    // 3. Get all active funds for live NAV + returns
    const { data: funds, error: fError } = await supabase
      .from('funds')
      .select('id, slug, name, current_nav, nav, returns');

    if (fError) throw fError;

    const fundMap = {};
    (funds || []).forEach(f => {
      fundMap[f.slug] = f;  // wishlist.fund_id is the slug
    });

    let sentCount = 0;
    let skipCount = 0;
    const dateLabel = new Date().toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    });

    // 4. Email each lead that has saved funds
    for (const lead of leads) {
      const items = wishlistByLead[lead.id];
      if (!items || items.length === 0) {
        skipCount++;
        continue;
      }

      const name = lead.display_name || lead.name || 'Investor';
      const firstName = name.split(' ')[0];

      // Build fund rows HTML
      const fundRows = items.map(item => {
        const fund = fundMap[item.fund_id];
        const navValue = fund?.current_nav || fund?.nav || item.last_nav_seen;
        const navDisplay = navValue ? `$${parseFloat(navValue).toFixed(2)}` : 'N/A';
        const return1Y = fund?.returns?.['1Y'];
        const returnDisplay = (return1Y !== null && return1Y !== undefined)
          ? `${return1Y > 0 ? '+' : ''}${return1Y}%`
          : 'N/A';
        const returnColor = return1Y > 0 ? '#22C55E' : return1Y < 0 ? '#EF4444' : '#8A9BBB';

        return `
          <tr>
            <td style="padding:14px 16px;border-bottom:1px solid #1A2D4A;
              color:#F0EDE6;font-size:15px;">
              ${item.fund_name}
            </td>
            <td style="padding:14px 16px;border-bottom:1px solid #1A2D4A;
              color:#C5A059;font-weight:700;font-size:17px;text-align:center;">
              ${navDisplay}
            </td>
            <td style="padding:14px 16px;border-bottom:1px solid #1A2D4A;
              color:${returnColor};font-weight:700;text-align:center;">
              ${returnDisplay}
            </td>
          </tr>
        `;
      }).join('');

      const emailHtml = `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;
          background:#060E1F;color:#F0EDE6;padding:40px;border-radius:12px;">

          <h2 style="color:#C5A059;margin:0 0 4px;font-size:24px;">
            GIFT City Fund Tracker
          </h2>
          <p style="color:#8A9BBB;margin:0 0 32px;font-size:13px;">
            Daily Fund Update · ${dateLabel}
          </p>

          <p style="font-size:16px;margin-bottom:8px;">Hi ${firstName},</p>
          <p style="color:#8A9BBB;margin-bottom:28px;font-size:15px;">
            Here is today's update on your ${items.length} tracked
            GIFT City fund${items.length > 1 ? 's' : ''}.
          </p>

          <table style="width:100%;border-collapse:collapse;
            background:#0F1E35;border-radius:8px;overflow:hidden;">
            <thead>
              <tr style="background:#1A2D4A;">
                <th style="padding:12px 16px;text-align:left;color:#8A9BBB;
                  font-size:11px;text-transform:uppercase;letter-spacing:0.1em;">
                  Fund
                </th>
                <th style="padding:12px 16px;text-align:center;color:#8A9BBB;
                  font-size:11px;text-transform:uppercase;letter-spacing:0.1em;">
                  Current NAV
                </th>
                <th style="padding:12px 16px;text-align:center;color:#8A9BBB;
                  font-size:11px;text-transform:uppercase;letter-spacing:0.1em;">
                  1Y Return
                </th>
              </tr>
            </thead>
            <tbody>${fundRows}</tbody>
          </table>

          <div style="margin-top:32px;padding:24px;background:#0F1E35;
            border-radius:8px;border:1px solid #1A2D4A;text-align:center;">
            <p style="color:#8A9BBB;margin-bottom:16px;font-size:14px;">
              Want personalised advice on your watchlist?
            </p>
            <a href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
              style="background:#C5A059;color:#060E1F;padding:14px 32px;
              border-radius:8px;font-weight:700;text-decoration:none;
              font-size:14px;display:inline-block;">
              Book Free Consultation →
            </a>
          </div>

          <hr style="border-color:#1A2D4A;margin:32px 0;">
          <p style="color:#8A9BBB;font-size:12px;text-align:center;margin:0;">
            You are receiving this because you saved funds on GIFT City Tracker.
            <br>
            <a href="https://gift-city-tracker.vercel.app/watchlist"
              style="color:#C5A059;">View your watchlist</a>
          </p>
        </div>
      `;

      const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
      const fromName  = process.env.RESEND_FROM_NAME  || 'GIFT City Fund Tracker';

      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${fromName} <${fromEmail}>`,
          to: [lead.email],
          subject: `Your GIFT City Fund Update — ${dateLabel}`,
          html: emailHtml,
        }),
      });

      if (!emailRes.ok) {
        const errBody = await emailRes.text();
        console.error(`[cron-watchlist] Resend failed for ${lead.email} (${emailRes.status}):`, errBody);
        continue;
      }

      // Log notification in Supabase
      await supabase.from('notifications').insert({
        lead_id: lead.id,
        type: 'daily_update',
        title: 'Daily Fund Update Sent',
        message: `Email sent for ${items.length} tracked fund(s)`,
        is_read: false,
        created_at: new Date().toISOString(),
      });

      sentCount++;
      console.log(`[cron-watchlist] Sent update to ${lead.email} (${items.length} funds)`);
    }

    const summary = {
      success: true,
      sent_to: sentCount,
      skipped_no_funds: skipCount,
      total_verified_leads: leads.length,
      timestamp: new Date().toISOString(),
    };

    console.log('[cron-watchlist] === COMPLETED ===', JSON.stringify(summary));
    return res.status(200).json(summary);

  } catch (error) {
    console.error('[cron-watchlist] Fatal error:', error);
    return res.status(500).json({ error: error.message });
  }
}
