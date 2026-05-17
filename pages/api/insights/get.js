// pages/api/insights/get.js
import { getAdminClient } from '../../../lib/supabase.js';
import { mapFundData } from '../../../lib/dataMapper.js';
import { compilePersonalizedWatchlistNews } from '../../../lib/newsEngine.js';
import { generateUserInsights } from '../../../lib/insightsEngine.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, viewed } = req.query;
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  const supabase = getAdminClient();

  try {
    // 1. Fetch user lead ID
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .single();

    if (leadError || !lead) {
      return res.status(404).json({ error: 'User not found' });
    }

    // 2. Self-Healing Cache Check: Look for a fresh 'ai_insight' notification row (< 24h old)
    const { data: cachedRows, error: cacheError } = await supabase
      .from('notifications')
      .select('*')
      .eq('lead_id', lead.id)
      .eq('type', 'ai_insight')
      .order('created_at', { ascending: false })
      .limit(1);

    if (cacheError) throw cacheError;

    if (cachedRows && cachedRows.length > 0) {
      const latestCache = cachedRows[0];
      const cacheAgeMs = new Date() - new Date(latestCache.created_at);
      const isFresh = cacheAgeMs < 24 * 60 * 60 * 1000; // < 24 hours

      if (isFresh) {
        try {
          const parsedInsights = JSON.parse(latestCache.message);
          console.log(`[OBSERVABILITY] AI Insight CACHE HIT for user: ${email}`);
          return res.status(200).json({
            insights: parsedInsights,
            cached: true,
            cachedAt: latestCache.created_at
          });
        } catch (parseErr) {
          console.warn(`[OBSERVABILITY] Stale or malformed insights cache payload for ${email}, recalculating...`, parseErr);
        }
      }
    }

    console.log(`[OBSERVABILITY] AI Insight CACHE MISS for user: ${email}. Regenerating telemetry...`);
    // 3. Recalculation Phase: Fetch wishlist, active funds, and news feed
    const { data: wishlist, error: wishlistError } = await supabase
      .from('wishlist')
      .select('*')
      .eq('lead_id', lead.id)
      .order('added_at', { ascending: false });

    if (wishlistError) throw wishlistError;

    const { data: funds, error: fundsError } = await supabase
      .from('funds')
      .select('*, nav_history(nav_date, nav_value)')
      .eq('is_active', true);

    if (fundsError) throw fundsError;

    // Map database models into standard UI shapes using shared dataMapper utility
    const mappedAllFunds = (funds || []).map(mapFundData);

    // Merge details to formulate wishlist mapped fund list
    const wishlistFunds = (wishlist || []).map(item => {
      const fundDetails = mappedAllFunds.find(f => f.id === item.fund_id);
      return fundDetails;
    }).filter(Boolean);

    // Parse viewed fund slugs passed dynamically from the client (localStorage sync)
    const viewedSlugs = viewed
      ? viewed.split(',')
          .map(s => s.trim())
          .filter(Boolean)
      : [];

    const viewedFunds = mappedAllFunds.filter(f => viewedSlugs.includes(f.id));

    // Compile matching verified news feed matching user watchlist exposure
    const compiledNews = await compilePersonalizedWatchlistNews(
      wishlist || [],
      funds || [],
      lead.id,
      false
    );

    // 4. Calculate dynamic insights
    const computedInsights = generateUserInsights(lead.id, wishlistFunds, viewedFunds, compiledNews);

    // 5. Caching Write: Clear older insights rows for the user to prevent clutter, then save
    await supabase
      .from('notifications')
      .delete()
      .eq('lead_id', lead.id)
      .eq('type', 'ai_insight');

    const { error: insertError } = await supabase
      .from('notifications')
      .insert({
        lead_id: lead.id,
        type: 'ai_insight',
        title: 'AI Insights Cache Payload',
        message: JSON.stringify(computedInsights),
        created_at: new Date().toISOString()
      });

    if (insertError) {
      console.error(`[OBSERVABILITY] Failed to cache AI Insights in database for ${email}, returning raw payload instead.`, insertError);
    }

    return res.status(200).json({
      insights: computedInsights,
      cached: false,
      cachedAt: new Date().toISOString()
    });

  } catch (err) {
    console.error('AI Insights API Error:', err);
    return res.status(500).json({ error: 'Internal server error', details: err.message });
  }
}
