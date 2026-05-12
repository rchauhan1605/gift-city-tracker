// pages/api/wishlist/get.js
import { getAdminClient } from '../../../lib/supabase';
import { mapFundData } from '../../../lib/dataMapper';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const { email } = req.query;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  const supabase = getAdminClient();

  try {
    // 1. Get lead ID
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .single();

    if (leadError || !lead) return res.status(404).json({ error: 'User not found' });

    // 2. Get wishlist items
    const { data: wishlist, error: wishlistError } = await supabase
      .from('wishlist')
      .select('*')
      .eq('lead_id', lead.id)
      .order('added_at', { ascending: false });

    if (wishlistError) throw wishlistError;

    // 3. Get all funds to merge data (or we could join, but merging is cleaner if using lib/dataMapper)
    const { data: funds } = await supabase
      .from('funds')
      .select('*, nav_history(nav_date, nav_value)')
      .eq('is_active', true);

    const mappedFunds = (funds || []).map(mapFundData);

    const mergedWishlist = (wishlist || []).map(item => {
      const fundDetails = mappedFunds.find(f => f.id === item.fund_id);
      return {
        ...item,
        fund_details: fundDetails || null
      };
    });

    return res.status(200).json({ wishlist: mergedWishlist });
  } catch (err) {
    console.error('Wishlist Get Error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
