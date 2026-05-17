// pages/api/notifications/news-feed.js
// ============================================================
// Real-time Dashboard News Feed API using the shared modular
// News Relevance & Article Accuracy Validation Engine.
// ============================================================

import { getAdminClient } from '../../../lib/supabase';
import { compilePersonalizedWatchlistNews } from '../../../lib/newsEngine';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email } = req.query;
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

    // 2. Fetch user's active watchlist
    const { data: watchlist, error: wishlistError } = await supabase
      .from('wishlist')
      .select('fund_id, fund_name')
      .eq('lead_id', lead.id);

    if (wishlistError) {
      throw wishlistError;
    }

    if (!watchlist || watchlist.length === 0) {
      return res.status(200).json({ articles: [] });
    }

    // 3. Fetch active funds details for matching categories
    const { data: funds, error: fundsError } = await supabase
      .from('funds')
      .select('*')
      .eq('is_active', true);

    if (fundsError) throw fundsError;

    // 4. Compile personalized, score-ranked, and network-validated news
    const compiledArticles = await compilePersonalizedWatchlistNews(
      watchlist,
      funds || [],
      lead.id,
      false // debugMode = false for clean dashboard logs
    );

    return res.status(200).json({ articles: compiledArticles });

  } catch (err) {
    console.error('News Feed API fatal error:', err);
    return res.status(500).json({ error: 'Internal server error', details: err.message });
  }
}
