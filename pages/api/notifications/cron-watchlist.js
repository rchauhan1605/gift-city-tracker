// pages/api/notifications/cron-watchlist.js
// ============================================================
// Daily cron — sends fund update emails (with news) to all
// users with saved funds. Runs at 13:00 UTC on weekdays.
//
// Security: Bearer CRON_SECRET in Authorization header.
// Schema:   wishlist uses lead_id (FK → leads.id)
// ============================================================

import { createClient } from '@supabase/supabase-js';
const { BrevoClient } = require('@getbrevo/brevo');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function sendEmailBrevo(to, subject, html, text) {
  const client = new BrevoClient({
    apiKey: process.env.BREVO_API_KEY
  })

  await client.transactionalEmails.sendTransacEmail({
    subject: subject,
    htmlContent: html,
    textContent: text,          // plain-text avoids Promotions tab
    sender: {
      name: 'Rahul from Gift City Tracker',
      email: process.env.BREVO_FROM_EMAIL || 'giftcitytracker@gmail.com'
    },
    to: [{ email: to }],
    headers: {
      // signals transactional mail to Gmail
      'List-Unsubscribe': '<https://gift-city-tracker.vercel.app/watchlist>',
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      'X-Entity-Ref-ID': `giftcity-watchlist-${Date.now()}`,
    },
  })
}

// ── News query map per fund slug ─────────────────────────────
const QUERY_MAP = {
  'ppfas-nasdaq-100':       'Nasdaq 100 technology stocks',
  'ppfas-sp500':            'S&P 500 US equity market',
  'dsp-global-equity':      'global equity markets investing',
  'baroda-bnp-us-smallcap': 'US small cap stocks',
  'mirae-global-allocation':'global allocation multi-asset funds',
  'edelweiss-greater-china':'China stock market economy',
  'hdfc-developed-markets': 'developed markets investing Europe Japan',
  'kotak-international-reit':'global REIT real estate investment',
};

// ── Fetch live news from GNews API ──────────────────────────
async function getNewsForFund(fundName, fundId) {
  try {
    const apiKey = process.env.GNEWS_API_KEY;
    if (!apiKey) {
      console.log(`[news] No GNEWS_API_KEY — using mock for ${fundId}`);
      return getMockNews(fundName);
    }

    const query = QUERY_MAP[fundId] || `${fundName} investment`;
    const url =
      `https://gnews.io/api/v4/search?` +
      `q=${encodeURIComponent(query)}&` +
      `lang=en&country=us&max=3&` +
      `token=${apiKey}`;

    const response = await fetch(url, {
      headers: { 'User-Agent': 'GiftCityTracker/1.0' },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.warn(`[news] GNews returned ${response.status} for ${fundId}`);
      return getMockNews(fundName);
    }

    const data = await response.json();

    if (!data.articles || data.articles.length === 0) {
      return getMockNews(fundName);
    }

    return data.articles.slice(0, 3).map(a => ({
      title:       a.title,
      summary:     a.description || (a.content ? a.content.substring(0, 160) + '…' : 'Read the full article for more details.'),
      url:         a.url,
      source:      a.source?.name || 'News',
      publishedAt: a.publishedAt
        ? new Date(a.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
        : '',
    }));

  } catch (err) {
    console.error(`[news] Fetch error for ${fundId}:`, err.message);
    return getMockNews(fundName);
  }
}

// ── Mock news fallback (no API key needed) ───────────────────
function getMockNews(fundName) {
  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
  return [
    {
      title:       `Global markets show resilience — ${fundName} tracking benchmark`,
      summary:     'International equity markets demonstrated stability amid global macroeconomic conditions. GIFT City outbound funds continue to provide Indian HNI investors diversified USD-denominated exposure.',
      url:         'https://gift-city-tracker.vercel.app',
      source:      'Market Update',
      publishedAt: today,
    },
    {
      title:       'IFSCA strengthens GIFT City framework for outbound investments',
      summary:     'Regulatory developments continue to support the growth of GIFT City as India\'s premier international financial hub, creating favourable conditions for outbound fund investors.',
      url:         'https://gift-city-tracker.vercel.app',
      source:      'GIFT City Update',
      publishedAt: today,
    },
    {
      title:       'USD-INR exchange rate impact on outbound fund returns',
      summary:     'Currency movements remain a key factor for GIFT City fund investors. USD-denominated returns provide a natural hedge against long-term rupee depreciation.',
      url:         'https://gift-city-tracker.vercel.app',
      source:      'Currency Watch',
      publishedAt: today,
    },
  ];
}

// ── Build HTML for one news article ─────────────────────────
function buildArticleHtml(article) {
  return `
    <div style="padding:12px 0;border-bottom:1px solid #1A2D4A;">
      <a href="${article.url}"
        target="_blank"
        style="color:#F0EDE6;font-size:14px;font-weight:700;
          text-decoration:none;display:block;margin-bottom:6px;
          line-height:1.5;">
        ${article.title}
      </a>
      <p style="color:#8A9BBB;font-size:12px;margin:0 0 6px 0;
        line-height:1.6;">
        ${article.summary}
      </p>
      <div style="display:flex;gap:12px;align-items:center;">
        <span style="color:#C5A059;font-size:11px;font-weight:700;
          text-transform:uppercase;letter-spacing:0.06em;">
          ${article.source}
        </span>
        ${article.publishedAt ? `<span style="color:#52617A;font-size:11px;">${article.publishedAt}</span>` : ''}
      </div>
    </div>
  `;
}

// ── Build HTML for one fund section ─────────────────────────
function buildFundSectionHtml(item, fund, newsArticles) {
  const navValue  = fund?.current_nav || item.last_nav_seen;
  const navDisplay = navValue ? `$${parseFloat(navValue).toFixed(2)}` : 'N/A';
  const return1Y  = fund?.return_1y;
  const returnDisplay = (return1Y !== null && return1Y !== undefined)
    ? `${return1Y > 0 ? '+' : ''}${return1Y}%`
    : '—';
  const returnColor = return1Y > 0 ? '#22C55E' : return1Y < 0 ? '#EF4444' : '#8A9BBB';
  const newsHtml = newsArticles.map(buildArticleHtml).join('');

  return `
    <div style="background:#0F1E35;border:1px solid #1A2D4A;
      border-radius:12px;padding:24px;margin-bottom:20px;">

      <!-- Fund Header: name + NAV -->
      <div style="display:flex;justify-content:space-between;
        align-items:flex-start;margin-bottom:16px;
        flex-wrap:wrap;gap:8px;">
        <div style="flex:1;min-width:0;">
          <div style="color:#8A9BBB;font-size:10px;font-weight:700;
            text-transform:uppercase;letter-spacing:0.1em;
            margin-bottom:4px;">
            TRACKED FUND
          </div>
          <div style="color:#F0EDE6;font-size:18px;font-weight:700;
            line-height:1.3;">
            ${item.fund_name}
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div style="color:#C5A059;font-size:26px;font-weight:900;
            font-family:Georgia,serif;line-height:1;">
            ${navDisplay}
          </div>
          <div style="color:${returnColor};font-size:13px;
            font-weight:700;margin-top:4px;">
            ${returnDisplay} &nbsp;1Y Return
          </div>
        </div>
      </div>

      <!-- Divider -->
      <div style="height:1px;background:#1A2D4A;margin:16px 0;"></div>

      <!-- News Section -->
      <div>
        <div style="color:#8A9BBB;font-size:10px;font-weight:700;
          text-transform:uppercase;letter-spacing:0.1em;
          margin-bottom:12px;">
          📰 &nbsp;RELATED MARKET NEWS
        </div>
        ${newsHtml}
      </div>

      <!-- Fund CTA -->
      <div style="margin-top:18px;text-align:center;">
        <a href="https://gift-city-tracker.vercel.app/fund/${item.fund_id}"
          target="_blank"
          style="color:#C5A059;font-size:13px;font-weight:700;
            text-decoration:none;">
          View Full Performance &amp; Chart →
        </a>
      </div>
    </div>
  `;
}

// ── Build the full email HTML ────────────────────────────────
function buildFullEmail(firstName, name, items, fundSections, dateLabel) {
  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body style="margin:0;padding:0;background:#060E1F;font-family:Arial,Helvetica,sans-serif;">

      <div style="max-width:600px;margin:0 auto;padding:32px 16px;">

        <!-- ── Header ── -->
        <div style="text-align:center;margin-bottom:32px;">
          <div style="color:#C5A059;font-size:22px;font-weight:900;
            letter-spacing:0.08em;">
            GIFT CITY FUND TRACKER
          </div>
          <div style="color:#8A9BBB;font-size:13px;margin-top:4px;">
            Daily Watchlist Update · ${dateLabel}
          </div>
        </div>

        <!-- ── Greeting ── -->
        <p style="color:#F0EDE6;font-size:16px;margin:0 0 6px 0;">
          Hi ${firstName},
        </p>
        <p style="color:#8A9BBB;font-size:14px;margin:0 0 28px 0;
          line-height:1.7;">
          Here is today's update on your ${items.length} tracked
          GIFT City fund${items.length > 1 ? 's' : ''},
          including the latest relevant market news.
        </p>

        <!-- ── Fund Sections ── -->
        ${fundSections.join('')}

        <!-- ── Consultation note (plain link, not a button) ── -->
        <p style="color:#8A9BBB;font-size:13px;text-align:center;
          margin:8px 0 0 0;line-height:1.6;">
          Have questions about these funds?
          <a href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
            target="_blank" style="color:#C5A059;text-decoration:none;font-weight:700;">
            Book a free call with a GIFT City specialist →
          </a>
        </p>

        <!-- ── Footer ── -->
        <div style="text-align:center;margin-top:32px;
          padding-top:24px;border-top:1px solid #1A2D4A;">
          <a href="https://gift-city-tracker.vercel.app/watchlist"
            target="_blank"
            style="color:#C5A059;font-size:13px;font-weight:700;
              text-decoration:none;display:block;
              margin-bottom:12px;">
            View Your Full Watchlist →
          </a>
          <p style="color:#52617A;font-size:11px;margin:0;
            line-height:1.6;">
            You receive this because you track funds on
            Gift City Fund Tracker.<br>
            © ${new Date().getFullYear()} Thefynprint.
            All rights reserved.
          </p>
        </div>

      </div>
    </body>
    </html>
  `;
}

// ── Main handler ─────────────────────────────────────────────
export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // ── Auth ─────────────────────────────────────────────────
  const authHeader = req.headers['authorization'];
  const secret     = process.env.CRON_SECRET;

  if (!secret) {
    console.error('[cron-watchlist] CRON_SECRET not configured');
    return res.status(500).json({ error: 'Server misconfiguration' });
  }
  if (authHeader !== `Bearer ${secret}`) {
    console.warn('[cron-watchlist] Unauthorized attempt blocked');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const brevoApiKey = process.env.BREVO_API_KEY;
  if (!brevoApiKey) {
    console.error('[cron-watchlist] BREVO_API_KEY not configured');
    return res.status(500).json({ error: 'BREVO_API_KEY not set' });
  }

  try {
    console.log('[cron-watchlist] === DAILY FUND UPDATE CRON STARTED ===');

    // 1. Verified leads
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('id, email, display_name, name')
      .eq('verified', true);

    if (leadsError) throw leadsError;
    if (!leads || leads.length === 0) {
      return res.status(200).json({ message: 'No verified leads', sent_to: 0 });
    }

    // 2. All wishlist items
    const { data: allWishlist, error: wError } = await supabase
      .from('wishlist')
      .select('lead_id, fund_id, fund_name, last_nav_seen');

    if (wError) throw wError;

    const wishlistByLead = {};
    (allWishlist || []).forEach(item => {
      if (!wishlistByLead[item.lead_id]) wishlistByLead[item.lead_id] = [];
      wishlistByLead[item.lead_id].push(item);
    });

    // 3. All active funds (correct DB columns)
    const { data: funds, error: fError } = await supabase
      .from('funds')
      .select('id, slug, name, current_nav, return_1y');

    if (fError) throw fError;

    const fundMap = {};
    (funds || []).forEach(f => { fundMap[f.slug] = f; });

    let sentCount = 0;
    let skipCount = 0;
    const dateLabel = new Date().toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });

    // 4. Email each lead that has saved funds
    for (const lead of leads) {
      const items = wishlistByLead[lead.id];
      if (!items || items.length === 0) { skipCount++; continue; }

      const name      = lead.display_name || lead.name || 'Investor';
      const firstName = name.split(' ')[0];

      // Build per-fund sections (fetch news for each)
      const fundSections = [];
      for (const item of items) {
        const fund    = fundMap[item.fund_id];
        const news    = await getNewsForFund(item.fund_name, item.fund_id);
        fundSections.push(buildFundSectionHtml(item, fund, news));
      }

      const emailHtml = buildFullEmail(firstName, name, items, fundSections, dateLabel);

      // Plain-text version — key for avoiding Gmail Promotions tab
      const emailText = [
        `Hi ${firstName},`,
        ``,
        `Here is today's update on your ${items.length} tracked GIFT City fund${items.length > 1 ? 's' : ''}.`,
        ``,
        ...items.map(item => {
          const fund = fundMap[item.fund_id];
          const nav  = fund?.current_nav ? `$${parseFloat(fund.current_nav).toFixed(2)}` : 'N/A';
          const ret  = (fund?.return_1y != null) ? `${fund.return_1y > 0 ? '+' : ''}${fund.return_1y}% (1Y)` : 'N/A';
          return `• ${item.fund_name}\n  NAV: ${nav}  |  1Y Return: ${ret}\n  https://gift-city-tracker.vercel.app/fund/${item.fund_id}`;
        }),
        ``,
        `View your full watchlist: https://gift-city-tracker.vercel.app/watchlist`,
        ``,
        `Have questions? Book a free call: https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment`,
        ``,
        `— Rahul, Gift City Fund Tracker`,
        `© ${new Date().getFullYear()} Thefynprint. You receive this because you track funds on Gift City Fund Tracker.`,
      ].join('\n');

      try {
        await sendEmailBrevo(
          lead.email,
          `${firstName}, your ${items.length} GIFT City fund update — ${dateLabel}`,
          emailHtml,
          emailText
        );

        // Log notification
        await supabase.from('notifications').insert({
          lead_id:    lead.id,
          type:       'daily_update',
          title:      'Daily Fund Update Sent',
          message:    `Email with NAV + news sent for ${items.length} tracked fund(s)`,
          is_read:    false,
          created_at: new Date().toISOString(),
        });

        sentCount++;
        console.log(`[cron-watchlist] Sent via Brevo to ${lead.email} (${items.length} funds)`);
      } catch (brevoErr) {
        const errorMsg = brevoErr.response?.data?.message || brevoErr.message || 'Unknown Brevo error'
        console.error(`[cron-watchlist] Brevo failed for ${lead.email}:`, errorMsg);
      }
    }

    const summary = {
      success: true,
      sent_to: sentCount,
      skipped_no_funds: skipCount,
      total_verified_leads: leads.length,
      gnews_enabled: !!process.env.GNEWS_API_KEY,
      timestamp: new Date().toISOString(),
    };

    console.log('[cron-watchlist] === COMPLETED ===', JSON.stringify(summary));
    return res.status(200).json(summary);

  } catch (error) {
    console.error('[cron-watchlist] Fatal error:', error);
    return res.status(500).json({ error: error.message });
  }
}
