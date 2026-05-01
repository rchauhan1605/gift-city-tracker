import { supabase } from '../../lib/supabase';
import { mapFundData } from '../../lib/dataMapper';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  // Never let CDN or browser cache fund data — NAV updates must be instant
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  const { slug } = req.query;
  try {
    if (slug) {
      // Single fund query (used by SWR on detail pages)
      const { data: fund, error } = await supabase
        .from('funds')
        .select('*, nav_history(nav_date, nav_value)')
        .eq('slug', slug)
        .eq('is_active', true)
        .order('nav_date', { referencedTable: 'nav_history', ascending: true })
        .single();
      if (error || !fund) return res.status(404).json({ error: 'Fund not found' });
      return res.status(200).json({ fund: mapFundData(fund) });
    }

    // All funds query (used by SWR on homepage and compare page)
    const { data: funds, error } = await supabase
      .from('funds')
      .select('*, nav_history(nav_date, nav_value)')
      .eq('is_active', true)
      .order('name');
    if (error) throw error;
    return res.status(200).json({ funds: (funds || []).map(mapFundData) });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch funds', details: error.message });
  }
}