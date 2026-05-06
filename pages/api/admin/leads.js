// pages/api/admin/leads.js
import { getAdminClient } from '../../../lib/supabase';
import { getAdminSession } from './auth';

export default async function handler(req, res) {
  // Auth check
  const session = getAdminSession(req);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabase = getAdminClient();

  if (req.method === 'GET') {
    try {
      const { data: leads, error } = await supabase
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      return res.status(200).json({ leads });
    } catch (error) {
      console.error('Fetch Leads Error:', error);
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
