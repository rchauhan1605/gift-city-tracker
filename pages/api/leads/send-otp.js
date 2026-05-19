// pages/api/leads/send-otp.js
// OTP delivery via Resend.com (email)
import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { name, email, mode = 'new' } = req.body;

  if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    return res.status(400).json({ error: 'A valid email address is required' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const supabase   = getAdminClient();
  const now        = new Date();
  const tenMinsAgo = new Date(now.getTime() - 10 * 60 * 1000);

  try {
    const { data: lead, error: fetchError } = await supabase
      .from('leads')
      .select('*')
      .eq('email', cleanEmail)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

    let attempts = 0;
    if (lead) {
      const lastAttempt = lead.otp_last_attempt ? new Date(lead.otp_last_attempt.endsWith('Z') ? lead.otp_last_attempt : `${lead.otp_last_attempt}Z`) : null;
      if (lastAttempt && lastAttempt > tenMinsAgo) {
        if ((lead.otp_attempts || 0) >= 3) return res.status(429).json({ error: 'Too many requests' });
        attempts = (lead.otp_attempts || 0) + 1;
      } else {
        attempts = 1;
      }
    } else {
      attempts = 1;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);

    const { error: upsertError } = await supabase
      .from('leads')
      .upsert({
        email: cleanEmail,
        display_name: name || (lead ? (lead.display_name || lead.name) : null),
        name: name || (lead ? lead.name : null),
        otp,
        otp_expires_at: expiresAt.toISOString(),
        otp_attempts: attempts,
        otp_last_attempt: now.toISOString(),
        last_seen_at: now.toISOString(),
        login_count: lead ? (lead.login_count || 0) + 1 : 1,
      }, { onConflict: 'email' });

    if (upsertError) throw upsertError;

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.log(`DEV — OTP for ${cleanEmail} : ${otp}`);
    } else {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
      const fromName  = process.env.RESEND_FROM_NAME  || 'GIFT City Fund Tracker';
      const firstName = name ? name.split(' ')[0] : (lead?.display_name || lead?.name || 'Investor');

      const isQuick = mode === 're-verify';
      const subject = isQuick ? `Quick verification — GIFT City Tracker` : `Your GIFT City Tracker OTP`;

      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: `${fromName} <${fromEmail}>`,
          to: [cleanEmail],
          subject: subject,
          html: buildOtpEmail(otp, firstName, isQuick),
        }),
      });

      if (!emailRes.ok) {
        const errBody = await emailRes.text();
        console.error(`[send-otp] Resend delivery failed (${emailRes.status}):`, errBody);
        return res.status(500).json({ error: 'Failed to send OTP email' });
      }

      console.log(`[send-otp] OTP email sent to ${cleanEmail} via Resend (status ${emailRes.status})`);
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Send OTP Error:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}

function buildOtpEmail(otp, firstName, isQuick) {
  const title = isQuick ? 'Quick Verification' : 'Welcome to GIFT City Fund Tracker';
  const sub = isQuick ? 'Verify your email to access your saved funds.' : 'Save funds, get NAV alerts, and stay ahead of the market.';
  
  return `
    <div style="font-family: sans-serif; background: #060E1F; color: #F0EDE6; padding: 40px; border-radius: 12px;">
      <h1 style="color: #C5A059; margin: 0 0 10px;">${title}</h1>
      <p style="color: #8A9BBB; font-size: 16px; margin: 0 0 30px;">Hi ${firstName}, ${sub}</p>
      <div style="background: #0F1E35; border: 1px solid #1A2D4A; padding: 30px; border-radius: 8px; text-align: center;">
        <p style="color: #8A9BBB; font-size: 12px; text-transform: uppercase; margin: 0 0 10px;">Verification Code</p>
        <p style="font-size: 42px; font-weight: bold; color: #C5A059; margin: 0; letter-spacing: 8px;">${otp}</p>
      </div>
      <p style="color: #52617A; font-size: 12px; margin-top: 20px;">Code expires in 10 minutes.</p>
    </div>
  `;
}
