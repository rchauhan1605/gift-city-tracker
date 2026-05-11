// pages/api/leads/verify-otp.js
// Verifies the 6-digit OTP sent to the user's email
// Lookup is now by email (not phone — email is the primary key)

import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ error: 'Email and OTP are required' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const supabase   = getAdminClient();

  try {
    // 1. Fetch lead by email
    const { data: lead, error: fetchError } = await supabase
      .from('leads')
      .select('*')
      .eq('email', cleanEmail)
      .single();

    if (fetchError || !lead) {
      return res.status(404).json({ error: 'Email not found. Please request a new OTP.' });
    }

    // 2. Check expiry — Supabase returns timestamps without 'Z', append for correct UTC parsing
    const expiresAtStr = lead.otp_expires_at
      ? (lead.otp_expires_at.endsWith('Z') ? lead.otp_expires_at : `${lead.otp_expires_at}Z`)
      : null;

    if (!expiresAtStr || new Date(expiresAtStr) < new Date()) {
      return res.status(400).json({ error: 'OTP expired. Please request a new one.' });
    }

    // 3. Verify OTP — explicit string comparison to avoid type mismatches
    if (lead.otp !== String(otp)) {
      return res.status(400).json({ error: 'Invalid OTP. Please check and try again.' });
    }

    // 4. Mark verified, clear OTP fields
    const { error: updateError } = await supabase
      .from('leads')
      .update({
        verified:       true,
        otp:            null,
        otp_expires_at: null,
        otp_attempts:   0,
      })
      .eq('email', cleanEmail);

    if (updateError) throw updateError;

    return res.status(200).json({ success: true });

  } catch (err) {
    console.error('Verify OTP Error:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
