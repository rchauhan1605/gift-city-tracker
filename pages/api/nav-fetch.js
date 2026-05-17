// pages/api/nav-fetch.js
// ============================================================
// Vercel cron job endpoint — runs daily at 8PM IST (14:30 UTC)
// Fetches NAV for all active funds via ISIN and saves to Supabase.
//
// vercel.json cron: "30 14 * * 1-5" (weekdays, 8PM IST)
//
// Can also be triggered manually from the admin dashboard.
// ============================================================

import { getAdminClient } from '../../lib/supabase';
import { fetchAllNavs } from '../../lib/navFetcher';
import { getAdminSession } from './admin/auth';

export default async function handler(req, res) {
  // Security: only allow GET from Vercel cron (has Authorization header)
  // or from admin dashboard (sends CRON_SECRET or has valid session)
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers['authorization'];
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.warn('[OBSERVABILITY] CRON_SECRET is not configured in the environment. Blocking nav-fetch execution for safety.');
    return res.status(500).json({ error: 'Server misconfiguration' });
  }

  // Vercel cron sends "Bearer <CRON_SECRET>" in Authorization header
  const isVercelCron = authHeader === `Bearer ${cronSecret}`;
  // Admin dashboard sends the secret directly
  const isAdminTrigger = req.headers['x-admin-secret'] === cronSecret;
  // Or has a valid admin session cookie
  const hasSession = !!getAdminSession(req);

  if (!isVercelCron && !isAdminTrigger && !hasSession && process.env.NODE_ENV === 'production') {
    console.warn('[OBSERVABILITY] Unauthorized nav-fetch invocation attempt blocked.');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabaseAdmin = getAdminClient();

  try {
    // 1. Get all active funds with ISINs
    const { data: funds, error: fetchError } = await supabaseAdmin
      .from('funds')
      .select('id, slug, isin, name, amc, current_nav, nav_source')
      .eq('is_active', true);

    if (fetchError) throw fetchError;
    if (!funds || funds.length === 0) {
      return res.status(200).json({ message: 'No active funds found', updated: 0 });
    }

    console.log(`[nav-fetch] Fetching NAVs for ${funds.length} funds...`);

    // 2. Fetch NAVs for all funds (AMFI file loaded once, shared)
    const navResults = await fetchAllNavs(funds);

    const today = new Date().toISOString().split('T')[0];
    const updates = [];
    const navHistoryRows = [];
    const auditRows = [];

    for (const result of navResults) {
      if (!result.nav) {
        // Nav not found — skip, flag for manual entry
        console.warn(`[nav-fetch] Manual entry needed: ${result.slug} (${result.isin})`);
        continue;
      }

      const fund = funds.find(f => f.slug === result.slug);
      if (!fund) continue;

      const navDate = result.date || today;

      // Build fund update row
      updates.push({
        id: fund.id,
        slug: fund.slug,
        name: fund.name,
        amc: fund.amc,
        isin: fund.isin,
        current_nav: result.nav,
        nav_date: navDate,
        nav_source: result.source,
        // If scheme_code was discovered, save it
        ...(result.schemeCode ? { scheme_code: result.schemeCode } : {}),
      });

      // Build nav_history row
      navHistoryRows.push({
        fund_id: fund.id,
        nav_date: navDate,
        nav_value: result.nav,
        source: result.source,
      });

      // If mfapi returned history, save historical NAVs too
      if (result.history && result.history.length > 0) {
        for (const h of result.history) {
          if (h.nav && h.date) {
            navHistoryRows.push({
              fund_id: fund.id,
              nav_date: h.date,
              nav_value: h.nav,
              source: 'mfapi',
            });
          }
        }
      }

      // Audit row
      auditRows.push({
        fund_id: fund.id,
        update_type: 'nav_auto',
        old_value: { nav: fund.current_nav },
        new_value: { nav: result.nav, date: navDate, source: result.source },
        updated_by: 'cron',
      });
    }

    // 3. Upsert fund NAVs
    if (updates.length > 0) {
      const { error: updateError } = await supabaseAdmin
        .from('funds')
        .upsert(updates, { onConflict: 'id' });

      if (updateError) {
        console.error('[nav-fetch] Fund update error:', updateError);
        throw updateError;
      }
    }

    // 4. Upsert nav_history (on conflict: do nothing, data already there)
    if (navHistoryRows.length > 0) {
      const { error: historyError } = await supabaseAdmin
        .from('nav_history')
        .upsert(navHistoryRows, { onConflict: 'fund_id,nav_date', ignoreDuplicates: true });

      if (historyError) {
        console.error('[nav-fetch] Nav history error:', historyError);
        // Non-fatal — continue
      }
    }

    // 5. Insert audit log
    if (auditRows.length > 0) {
      await supabaseAdmin.from('fund_updates').insert(auditRows);
    }

    // 6. Count how many need manual entry
    const manualNeeded = navResults.filter(r => !r.nav).map(r => r.slug);

    const summary = {
      message: 'NAV refresh complete',
      updated: updates.length,
      navHistorySaved: navHistoryRows.length,
      manualEntryNeeded: manualNeeded,
      timestamp: new Date().toISOString(),
    };

    console.log('[nav-fetch]', JSON.stringify(summary));
    return res.status(200).json(summary);

  } catch (error) {
    console.error('[nav-fetch] Fatal error:', error);
    return res.status(500).json({
      error: 'NAV refresh failed',
      details: error.message,
    });
  }
}
