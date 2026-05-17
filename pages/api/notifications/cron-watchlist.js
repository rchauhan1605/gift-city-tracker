// pages/api/notifications/cron-watchlist.js
// ============================================================
// Cron background job endpoint for 4x daily watchlist updates:
// 9:00 AM, 2:00 PM, 5:00 PM, 9:00 PM
//
// Securable via CRON_SECRET header verification.
// ============================================================

import { getAdminClient } from '../../../lib/supabase.js';
import { compilePersonalizedWatchlistNews } from '../../../lib/newsEngine.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // CRON_SECRET security validation
  const authHeader = req.headers['authorization'];
  const cronSecret = process.env.CRON_SECRET;
  
  if (!cronSecret) {
    console.warn('[OBSERVABILITY] CRON_SECRET is not configured in the environment. Blocking cron execution for safety.');
    return res.status(500).json({ error: 'Server misconfiguration' });
  }

  const isAuthorized = 
    authHeader === `Bearer ${cronSecret}` || 
    req.body?.secret === cronSecret || 
    req.query?.secret === cronSecret;

  if (!isAuthorized && process.env.NODE_ENV === 'production') {
    console.warn('[OBSERVABILITY] Unauthorized cron invocation attempt blocked.');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabase = getAdminClient();

  try {
    console.log('[OBSERVABILITY] === WATCHLIST UPDATE CRON STARTED ===');

    // 1. Fetch all active verified leads
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('id, email, name, display_name')
      .eq('verified', true);

    if (leadsError) throw leadsError;
    if (!leads || leads.length === 0) {
      console.log('No verified leads found. Exiting.');
      return res.status(200).json({ success: true, processed_users: 0, message: 'No verified leads found' });
    }

    // 2. Fetch all active funds and their NAV history to compute trends
    const { data: funds, error: fundsError } = await supabase
      .from('funds')
      .select('*, nav_history(nav_date, nav_value)')
      .eq('is_active', true);

    if (fundsError) throw fundsError;

    // Helper: Map and sort history for sparklines
    const mappedFunds = (funds || []).map(fund => {
      const history = (fund.nav_history || [])
        .sort((a, b) => new Date(a.nav_date) - new Date(b.nav_date))
        .slice(-7); // Last 7 data points
      
      const prevNav = history.length > 1 ? history[history.length - 2].nav_value : fund.current_nav;
      const currentNav = fund.current_nav || (history.length > 0 ? history[history.length - 1].nav_value : 0);
      const navChange = prevNav ? currentNav - prevNav : 0;
      const navChangePct = prevNav ? (navChange / prevNav) * 100 : 0;

      return {
        ...fund,
        currentNav,
        prevNav,
        navChange,
        navChangePct,
        trend: history.map(h => h.nav_value)
      };
    });

    let processedCount = 0;
    let notificationsInserted = 0;
    let emailsSent = 0;

    // 3. Process each lead's watchlist
    for (const lead of leads) {
      try {
        const { data: watchlist, error: wishlistError } = await supabase
          .from('wishlist')
          .select('fund_id, fund_name')
          .eq('lead_id', lead.id);

        if (wishlistError) {
          console.error(`[OBSERVABILITY] Error loading wishlist for ${lead.email}:`, wishlistError);
          continue;
        }

        if (!watchlist || watchlist.length === 0) {
          // User has an empty watchlist. Skip them.
          continue;
        }

        processedCount++;

        // Compile user-specific NAV updates
        const userUpdates = [];
        for (const item of watchlist) {
          const fundDetails = mappedFunds.find(f => f.slug === item.fund_id);
          if (!fundDetails) continue;

          userUpdates.push({
            fund_id: item.fund_id,
            fund_name: item.fund_name,
            current_nav: fundDetails.currentNav || 0,
            prev_nav: fundDetails.prevNav || 0,
            change: fundDetails.navChange || 0,
            change_pct: isNaN(fundDetails.navChangePct) ? 0 : fundDetails.navChangePct,
            trend: fundDetails.trend || []
          });
        }

        // Compile personalized and validated articles using the shared Modular News Engine
        const compiledArticles = await compilePersonalizedWatchlistNews(
          watchlist, 
          mappedFunds, 
          lead.id, 
          false // debugMode = false (clean logs)
        );

        // 4. Save notification to Supabase
        const title = `Watchlist Update: ${watchlist.length} Fund${watchlist.length > 1 ? 's' : ''} Performance & News`;
        const payload = {
          title,
          updates: userUpdates,
          articles: compiledArticles || [],
          updated_at: new Date().toISOString()
        };

        const { error: insertError } = await supabase
          .from('notifications')
          .insert({
            lead_id: lead.id,
            type: 'watchlist_update',
            title,
            message: JSON.stringify(payload),
            is_read: false,
            created_at: new Date().toISOString()
          });

        if (insertError) {
          console.error(`[OBSERVABILITY] Failed to insert notification for ${lead.email}:`, insertError);
          continue;
        }

        notificationsInserted++;

        // 5. Send highly polished responsive HTML email via Resend
        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
          console.warn(`[OBSERVABILITY] Missing RESEND_API_KEY. Skipping email for ${lead.email}.`);
        } else {
          const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
          const fromName  = process.env.RESEND_FROM_NAME  || 'GIFT City Fund Tracker';
          const userName  = lead.display_name || lead.name || 'Investor';

          try {
            const emailHtml = buildWatchlistEmailHtml(userName, userUpdates, compiledArticles || []);
            const emailRes = await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: { 
                'Authorization': `Bearer ${apiKey}`, 
                'Content-Type': 'application/json' 
              },
              body: JSON.stringify({
                from: `${fromName} <${fromEmail}>`,
                to: [lead.email],
                subject: `📊 GIFT City: Daily Portfolio & News Alert`,
                html: emailHtml,
              }),
            });

            if (emailRes.ok) {
              emailsSent++;
            } else {
              const errBody = await emailRes.text();
              console.error(`[OBSERVABILITY] Resend email delivery failed for ${lead.email}:`, errBody);
            }
          } catch (e) {
            console.error(`[OBSERVABILITY] Failed to dispatch email to ${lead.email}:`, e);
          }
        }
      } catch (err) {
        console.error(`[OBSERVABILITY] Hard failure processing cron for ${lead.email}:`, err);
        // Continue processing remaining leads even if one crashes
        continue;
      }
    }

    const summary = {
      success: true,
      processed_users: processedCount,
      notifications_inserted: notificationsInserted,
      emails_sent: emailsSent,
      timestamp: new Date().toISOString()
    };

    console.log(`[OBSERVABILITY] === WATCHLIST UPDATE CRON COMPLETED === | Leads Processed: ${processedCount} | DB Notifications: ${notificationsInserted} | Emails Sent: ${emailsSent}`);
    return res.status(200).json(summary);

  } catch (error) {
    console.error('[OBSERVABILITY] Watchlist cron fatal error:', error);
    return res.status(500).json({ error: 'Watchlist cron failed', details: error.message });
  }
}

// Build premium responsive HTML email
function buildWatchlistEmailHtml(name, updates = [], articles = []) {
  const updateRows = updates.map(up => {
    const isUp = up.change >= 0;
    const color = isUp ? '#4ADE80' : '#F87171';
    const sign = isUp ? '+' : '';
    return `
      <tr style="border-bottom: 1px solid #1A2D4A;">
        <td style="padding: 12px 8px; color: #F0EDE6; font-weight: bold; font-size: 14px;">${up.fund_name}</td>
        <td style="padding: 12px 8px; color: #F0EDE6; font-size: 14px; text-align: right;">$${up.current_nav.toFixed(2)}</td>
        <td style="padding: 12px 8px; color: ${color}; font-weight: bold; font-size: 14px; text-align: right;">
          ${sign}${up.change_pct.toFixed(2)}%
        </td>
      </tr>
    `;
  }).join('');

  const articleCards = articles.map(art => {
    const sentiment = art.sentiment || 'neutral';
    
    // Curated high-contrast HSL color schemes for clean dark-mode presentation in major clients
    let badgeBg = '#1A2333';
    let badgeColor = '#8A9BBB';
    let label = 'Neutral Sentiment';

    if (sentiment === 'positive') {
      badgeBg = '#0E2E1B';
      badgeColor = '#4ADE80';
      label = 'Positive Sentiment';
    } else if (sentiment === 'negative') {
      badgeBg = '#3D1313';
      badgeColor = '#F87171';
      label = 'Cautious Sentiment';
    }

    return `
      <div style="background: #0F1E35; border: 1px solid #1A2D4A; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
        <!-- Bulletproof table layout for maximum email client compatibility (Outlook, Yahoo, Gmail) -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 8px;">
          <tr>
            <td style="color: #C5A059; font-size: 11px; font-weight: bold; text-transform: uppercase; text-align: left; padding: 0; vertical-align: middle;">
              ${art.source} • ${art.published_at}
            </td>
            <td style="text-align: right; padding: 0; vertical-align: middle;">
              <span style="background: ${badgeBg}; color: ${badgeColor}; font-size: 10px; font-weight: bold; padding: 3px 8px; border-radius: 4px; display: inline-block; white-space: nowrap;">
                ${label}
              </span>
            </td>
          </tr>
        </table>
        <h3 style="color: #F0EDE6; font-size: 15px; margin: 0 0 8px; font-weight: bold; line-height: 1.3;">${art.title}</h3>
        <p style="color: #8A9BBB; font-size: 13px; margin: 0 0 12px; line-height: 1.5;">${art.summary}</p>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 0; text-align: left; vertical-align: middle;">
              <a href="${art.url}" target="_blank" style="color: #C5A059; font-size: 13px; font-weight: bold; text-decoration: none;">Read Article →</a>
            </td>
            <td style="padding: 0; text-align: right; color: #52617A; font-size: 11px; vertical-align: middle;">
              Match Score: ${art.relevance_score}
            </td>
          </tr>
        </table>
      </div>
    `;
  }).join('');

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #060E1F; color: #F0EDE6; padding: 40px 20px; max-width: 600px; margin: 0 auto; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="color: #C5A059; font-size: 12px; font-weight: bold; tracking-letter: 2px; text-transform: uppercase;">GIFT City Outbound Fund Tracker</span>
        <h1 style="color: #F0EDE6; margin: 8px 0 0; font-size: 24px; font-weight: bold;">Your Watchlist Update</h1>
      </div>

      <p style="color: #8A9BBB; font-size: 15px; line-height: 1.5;">Hi ${name.split(' ')[0]},</p>
      <p style="color: #8A9BBB; font-size: 15px; line-height: 1.5; margin-bottom: 24px;">
        Here is your personalized 4x daily market summary. We've fetched the latest performance indicators and curated duplicate-free news specific to your portfolio.
      </p>

      <!-- Portfolio Table -->
      <div style="background: #0F1E35; border: 1px solid #1A2D4A; border-radius: 8px; padding: 16px; margin-bottom: 30px;">
        <h2 style="color: #C5A059; font-size: 14px; text-transform: uppercase; margin: 0 0 12px; font-weight: bold; border-bottom: 1px solid #1A2D4A; padding-bottom: 8px;">Fund Performance</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 1px solid #1A2D4A;">
              <th style="color: #8A9BBB; font-size: 12px; font-weight: bold; text-align: left; padding-bottom: 8px;">Fund Name</th>
              <th style="color: #8A9BBB; font-size: 12px; font-weight: bold; text-align: right; padding-bottom: 8px;">NAV</th>
              <th style="color: #8A9BBB; font-size: 12px; font-weight: bold; text-align: right; padding-bottom: 8px;">Daily Chg</th>
            </tr>
          </thead>
          <tbody>
            ${updateRows}
          </tbody>
        </table>
      </div>

      <!-- News Section -->
      <h2 style="color: #F0EDE6; font-size: 18px; font-weight: bold; margin-bottom: 16px;">Curated Intelligence</h2>
      ${articleCards}

      <!-- Consultation CTA -->
      <div style="background: linear-gradient(135deg, #1A2D4A 0%, #0F1E35 100%); border: 1px solid #C5A059; border-radius: 12px; padding: 24px; text-align: center; margin-top: 35px;">
        <h3 style="color: #F0EDE6; margin: 0 0 8px; font-size: 18px; font-weight: bold;">Want professional asset allocation advice?</h3>
        <p style="color: #8A9BBB; font-size: 14px; margin: 0 0 18px; line-height: 1.4;">
          Speak directly with our global investment experts. Schedule a free, personalized consultation at a time convenient for you.
        </p>
        <a href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment" target="_blank" style="background: #C5A059; color: #060E1F; display: inline-block; padding: 12px 28px; border-radius: 8px; font-weight: bold; text-decoration: none; font-size: 15px; transition: transform 0.2s;">
          Book Free Consultation →
        </a>
      </div>

      <div style="text-align: center; margin-top: 30px; border-top: 1px solid #1A2D4A; padding-top: 20px;">
        <p style="color: #52617A; font-size: 11px; margin: 0;">
          You are receiving this automated update because you track funds on the GIFT City Tracker. 
        </p>
        <p style="color: #52617A; font-size: 11px; margin: 4px 0 0;">
          <a href="https://gift-city-tracker.vercel.app" style="color: #C5A059; text-decoration: none;">Visit Online Dashboard</a> to update your watchlist.
        </p>
      </div>
    </div>
  `;
}
