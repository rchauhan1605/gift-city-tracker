// pages/api/leads/verify-otp.js
import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ error: 'Missing fields' });

  const cleanEmail = email.trim().toLowerCase();
  const supabase   = getAdminClient();

  try {
    const { data: lead, error: fetchError } = await supabase
      .from('leads')
      .select('*')
      .eq('email', cleanEmail)
      .single();

    if (fetchError || !lead) return res.status(404).json({ error: 'Email not found' });

    const expiresAtStr = lead.otp_expires_at ? (lead.otp_expires_at.endsWith('Z') ? lead.otp_expires_at : `${lead.otp_expires_at}Z`) : null;
    if (!expiresAtStr || new Date(expiresAtStr) < new Date()) {
      return res.status(400).json({ error: 'OTP expired' });
    }

    const isDev = process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_SITE_URL?.includes('localhost');
    const isBypass = isDev && String(otp) === '123456';

    if (!isBypass && lead.otp !== String(otp)) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    const { data: updatedUser, error: updateError } = await supabase
      .from('leads')
      .update({
        verified: true,
        otp: null,
        otp_expires_at: null,
        otp_attempts: 0,
        last_login_at: new Date().toISOString()
      })
      .eq('email', cleanEmail)
      .select()
      .single();

    if (updateError) throw updateError;

    return res.status(200).json({ 
      success: true, 
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        display_name: updatedUser.display_name || updatedUser.name,
        verified_at: updatedUser.last_login_at
      }
    });
  } catch (err) {
    console.error('Verify OTP Error:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
