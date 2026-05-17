// pages/api/wishlist/toggle.js
import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { fund_id, fund_name, email } = req.body;
  if (!fund_id || !email) return res.status(400).json({ error: 'Missing required fields' });

  const supabase = getAdminClient();

  try {
    // 1. Verify user exists and is verified
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .select('id, verified')
      .eq('email', email.toLowerCase().trim())
      .single();

    if (leadError || !lead) return res.status(404).json({ error: 'User not found' });
    if (!lead.verified) return res.status(403).json({ error: 'Please verify email first' });

    // 2. Check if already in wishlist
    const { data: existing } = await supabase
      .from('wishlist')
      .select('id')
      .eq('lead_id', lead.id)
      .eq('fund_id', fund_id)
      .single();

    if (existing) {
      // Remove
      await supabase.from('wishlist').delete().eq('id', existing.id);
      
      // Clear the user's AI Insight Cache since their portfolio changed
      await supabase.from('notifications').delete().eq('lead_id', lead.id).eq('type', 'ai_insight');
      console.log(`[OBSERVABILITY] AI Insight CACHE INVALIDATED for user: ${email} (Removed fund: ${fund_id})`);

      return res.status(200).json({ saved: false, fund_id });
    } else {
      // Get current NAV for this fund
      const { data: fund } = await supabase
        .from('funds')
        .select('nav')
        .eq('slug', fund_id)
        .single();

      // Add
      const { error: insertError } = await supabase
        .from('wishlist')
        .insert({
          lead_id: lead.id,
          fund_id,
          fund_name,
          last_nav_seen: fund?.nav || 0,
          added_at: new Date().toISOString()
        });

      if (insertError) throw insertError;

      // Clear the user's AI Insight Cache since their portfolio changed
      await supabase.from('notifications').delete().eq('lead_id', lead.id).eq('type', 'ai_insight');
      console.log(`[OBSERVABILITY] AI Insight CACHE INVALIDATED for user: ${email} (Added fund: ${fund_id})`);

      return res.status(200).json({ saved: true, fund_id });
    }
  } catch (err) {
    console.error('Wishlist Toggle Error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
