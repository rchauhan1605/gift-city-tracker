// pages/api/admin/audit.js
// ============================================================
// Returns the most recent 50 audit log entries.
// ============================================================

import { getAdminClient } from '../../../lib/supabase';
import { getAdminSession } from './auth';

export default async function handler(req, res) {
  const session = getAdminSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabase = getAdminClient();

  const { data, error } = await supabase
    .from('fund_updates')
    .select(`
      *,
      funds ( name )
    `)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    console.error('Audit Log API Error:', error);
    return res.status(500).json({ error: error.message });
  }

  // Map to flat structure for the UI
  const logs = (data || []).map(log => ({
    id: log.id,
    created_at: log.created_at,
    fund_name: log.funds?.name || 'System',
    update_type: log.update_type,
    old_value: typeof log.old_value === 'object' ? JSON.stringify(log.old_value) : log.old_value,
    new_value: typeof log.new_value === 'object' ? JSON.stringify(log.new_value) : log.new_value,
  }));

  return res.status(200).json({ logs });
}
