// pages/api/notifications/get.js
import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const { email } = req.query;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  const supabase = getAdminClient();

  try {
    // 1. Find lead by email
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .single();

    if (leadError || !lead) return res.status(404).json({ error: 'User not found' });

    // 2. Fetch last 10 notifications
    const { data: notifications, error: notifyError } = await supabase
      .from('notifications')
      .select('*')
      .eq('lead_id', lead.id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (notifyError) throw notifyError;

    // 3. Get unread count
    const { count: unread, error: countError } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('lead_id', lead.id)
      .eq('is_read', false);

    if (countError) throw countError;

    const parsedNotifications = (notifications || []).map(n => {
      if (n.type === 'watchlist_update') {
        try {
          return { ...n, message: JSON.parse(n.message) };
        } catch (e) {
          // fallback to raw message
        }
      }
      return n;
    });

    return res.status(200).json({ notifications: parsedNotifications, unread: unread || 0 });
  } catch (err) {
    console.error('Notifications Get Error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
