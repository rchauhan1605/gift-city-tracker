// pages/api/notifications/mark-read.js
import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { email, notification_id } = req.body;
  if (!email || !notification_id) return res.status(400).json({ error: 'Missing required fields' });

  const supabase = getAdminClient();

  try {
    // 1. Verify lead owns the notification
    const { data: lead } = await supabase
      .from('leads')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .single();

    if (!lead) return res.status(404).json({ error: 'User not found' });

    // 2. Mark as read
    let query = supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('lead_id', lead.id);

    if (notification_id !== 'all') {
      query = query.eq('id', notification_id);
    }

    const { error: updateError } = await query;

    if (updateError) throw updateError;

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Notification Mark Read Error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
