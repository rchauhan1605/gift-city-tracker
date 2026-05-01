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
    .from('audit_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.status(200).json({ logs: data });
}
