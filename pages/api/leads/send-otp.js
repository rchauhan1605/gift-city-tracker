// pages/api/leads/send-otp.js
import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { phone, email } = req.body;

  // 1. Validation
  if (!phone || phone.length !== 10) {
    return res.status(400).json({ error: 'Phone must be exactly 10 digits' });
  }
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return res.status(400).json({ error: 'Invalid Indian mobile number' });
  }
  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  const supabase = getAdminClient();
  const now = new Date();
  const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);

  try {
    // 2. Fetch existing lead for rate limiting check
    const { data: lead, error: fetchError } = await supabase
      .from('leads')
      .select('*')
      .eq('phone', phone)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 is "no rows found"
      throw fetchError;
    }

    let attempts = 0;
    let lastAttempt = null;

    if (lead) {
      // If already verified, tell frontend
      if (lead.verified) {
        return res.status(200).json({ alreadyRegistered: true });
      }

      attempts = lead.otp_attempts || 0;
      const lastAttemptStr = lead.otp_last_attempt
        ? (lead.otp_last_attempt.endsWith('Z') ? lead.otp_last_attempt : `${lead.otp_last_attempt}Z`)
        : null;
      lastAttempt = lastAttemptStr ? new Date(lastAttemptStr) : null;

      // Rate limiting: 3 attempts per 10 minutes
      if (lastAttempt && lastAttempt > tenMinutesAgo) {
        if (attempts >= 3) {
          return res.status(429).json({ error: 'Too many requests. Try after 10 minutes' });
        }
        attempts += 1;
      } else {
        // Reset attempts if last one was more than 10 mins ago
        attempts = 1;
      }
    } else {
      attempts = 1;
    }

    // 3. Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000); // 10 mins expiry

    // 4. Upsert lead
    const { error: upsertError } = await supabase
      .from('leads')
      .upsert({
        phone,
        email: email || (lead ? lead.email : null),
        otp,
        otp_expires_at: expiresAt.toISOString(),
        otp_attempts: attempts,
        otp_last_attempt: now.toISOString(),
        last_seen_at: now.toISOString(),
        visit_count: lead ? (lead.visit_count + 1) : 1,
      }, { onConflict: 'phone' });

    if (upsertError) throw upsertError;

    // 5. Send SMS via Fast2SMS
    if (process.env.NODE_ENV === 'development') {
      console.log('-----------------------------------');
      console.log(`DEV MODE - OTP for ${phone} is: ${otp}`);
      console.log('-----------------------------------');
    } else {
      const apiKey = process.env.FAST2SMS_API_KEY;
      if (!apiKey || apiKey === 'test_key_for_now') {
        console.error('FAST2SMS_API_KEY is not configured in production environment');
        return res.status(503).json({ error: 'SMS service not configured. Contact support.' });
      }

      // FUTURE: When budget allows, replace Fast2SMS with
      // WhatsApp Business API via Interakt (₹999/month)
      // or WATI. The phone numbers collected now will be
      // the contact list for that campaign.
      const fast2smsRes = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          'authorization': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otp,
          flash: 0,
          numbers: phone
        })
      });

      const fast2smsData = await fast2smsRes.json();
      if (!fast2smsData.return) {
        console.error('Fast2SMS Error:', JSON.stringify(fast2smsData));
        return res.status(500).json({ error: 'Failed to send OTP. Please try again later.' });
      }
    }

    return res.status(200).json({ success: true, message: 'OTP sent' });

  } catch (error) {
    console.error('Send OTP Error:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
