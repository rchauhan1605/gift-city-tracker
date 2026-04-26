import { supabase } from '../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const { slug } = req.query;
  try {
    if (slug) {
      const { data: fund, error } = await supabase
        .from('funds')
        .select('*, nav_history(nav_date, nav_value)')
        .eq('slug', slug)
        .eq('is_active', true)
        .order('nav_date', { referencedTable: 'nav_history', ascending: true })
        .single();
      if (error || !fund) return res.status(404).json({ error: 'Fund not found' });
      return res.status(200).json({ fund });
    }
    const { data: funds, error } = await supabase.from('funds').select('*').eq('is_active', true).order('name');
    if (error) throw error;
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json({ funds: funds || [] });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch funds', details: error.message });
  }
}