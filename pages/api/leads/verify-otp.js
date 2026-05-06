// pages/api/leads/verify-otp.js
import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { phone, otp } = req.body;

  if (!phone || !otp) {
    return res.status(400).json({ error: 'Phone and OTP are required' });
  }

  const supabase = getAdminClient();

  try {
    // 1. Fetch lead
    const { data: lead, error: fetchError } = await supabase
      .from('leads')
      .select('*')
      .eq('phone', phone)
      .single();

    if (fetchError || !lead) {
      return res.status(404).json({ error: 'Phone not found. Please request a new OTP.' });
    }

    // 2. Check Expiry — Supabase returns timestamps without 'Z', so we append it
    //    to ensure JavaScript parses as UTC (not local time, which would be wrong)
    const expiresAtStr = lead.otp_expires_at?.endsWith('Z')
      ? lead.otp_expires_at
      : `${lead.otp_expires_at}Z`;
    if (new Date(expiresAtStr) < new Date()) {
      return res.status(400).json({ error: 'OTP expired. Please request a new one.' });
    }

    // 3. Verify OTP
    if (lead.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // 4. Update lead
    const { error: updateError } = await supabase
      .from('leads')
      .update({
        verified: true,
        otp: null,
        otp_expires_at: null,
        otp_attempts: 0, // Reset attempts on successful verification
      })
      .eq('phone', phone);

    if (updateError) throw updateError;

    return res.status(200).json({ success: true });

  } catch (error) {
    console.error('Verify OTP Error:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
