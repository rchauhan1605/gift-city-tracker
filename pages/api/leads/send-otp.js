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

  console.log(`[send-otp] Request for: ${cleanEmail} | mode: ${mode} | NODE_ENV: ${process.env.NODE_ENV}`);
  console.log(`[send-otp] RESEND_API_KEY exists: ${!!process.env.RESEND_API_KEY}`);

  try {
    const { data: lead, error: fetchError } = await supabase
      .from('leads')
      .select('*')
      .eq('email', cleanEmail)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

    let attempts = 0;
    if (lead) {
      const lastAttempt = lead.otp_last_attempt
        ? new Date(lead.otp_last_attempt.endsWith('Z') ? lead.otp_last_attempt : `${lead.otp_last_attempt}Z`)
        : null;
      if (lastAttempt && lastAttempt > tenMinsAgo) {
        if ((lead.otp_attempts || 0) >= 3) return res.status(429).json({ error: 'Too many requests. Try again in 10 minutes.' });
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

    // ── Dev: print OTP to terminal ───────────────────────
    if (process.env.NODE_ENV === 'development') {
      console.log(`[OTP DEV] ✅ Code for ${cleanEmail}: ${otp}`);
      console.log(`[OTP DEV] ⏱ Expires at: ${expiresAt.toISOString()}`);
    }

    // ── Send real email if RESEND_API_KEY is configured ───────────────────────
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      if (process.env.NODE_ENV === 'development') {
        return res.status(200).json({ success: true, devMode: true });
      }
      console.error('[send-otp] RESEND_API_KEY is not set in environment');
      return res.status(500).json({ error: 'Email service not configured' });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
    const fromName  = process.env.RESEND_FROM_NAME  || 'GIFT City Fund Tracker';
    const firstName = name ? name.split(' ')[0] : (lead?.display_name || lead?.name || 'Investor');
    const isQuick   = mode === 're-verify';
    const subject   = isQuick ? `Quick verification — GIFT City Tracker` : `Your GIFT City Tracker OTP`;

    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [cleanEmail],
        subject,
        html: buildOtpEmail(otp, firstName, isQuick),
      }),
    });

    if (!emailRes.ok) {
      const errBody = await emailRes.text();
      console.error(`[send-otp] Resend delivery failed (${emailRes.status}):`, errBody);
      return res.status(500).json({ error: 'Failed to send OTP email. Please try again.' });
    }

    console.log(`[send-otp] ✅ Email sent to ${cleanEmail} (Resend status ${emailRes.status})`);
    return res.status(200).json({ success: true });

  } catch (err) {
    console.error('[send-otp] Full error:', err);
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  }
}

function buildOtpEmail(otp, firstName, isQuick) {
  const title = isQuick ? 'Quick Verification' : 'Welcome to GIFT City Fund Tracker';
  const sub   = isQuick
    ? 'Verify your email to access your saved funds.'
    : 'Save funds, get NAV alerts, and stay ahead of the market.';

  return `
    <!DOCTYPE html>
    <html>
    <body style="margin:0;padding:0;background:#060E1F;font-family:Arial,sans-serif;">
      <div style="max-width:480px;margin:40px auto;background:#0F1E35;border-radius:16px;
        padding:40px;border:1px solid #1A2D4A;">

        <div style="margin-bottom:20px;">
          <span style="color:#C5A059;font-size:18px;font-weight:800;">
            GIFT City Fund Tracker
          </span>
        </div>

        <h2 style="color:#F0EDE6;font-size:22px;margin:0 0 8px;">${title}</h2>
        <p style="color:#8A9BBB;font-size:15px;margin:0 0 28px;">
          Hi ${firstName}, ${sub}
        </p>

        <div style="background:#060E1F;border-radius:12px;padding:28px;
          text-align:center;margin-bottom:24px;border:1px solid #1A2D4A;">
          <p style="color:#8A9BBB;font-size:11px;text-transform:uppercase;
            letter-spacing:0.1em;margin:0 0 12px;">Verification Code</p>
          <p style="font-size:44px;font-weight:900;color:#C5A059;margin:0;
            letter-spacing:12px;line-height:1;">${otp}</p>
        </div>

        <p style="color:#52617A;font-size:12px;text-align:center;margin:0 0 28px;">
          Code expires in 10 minutes. Do not share it with anyone.
        </p>

        <div style="text-align:center;padding-top:20px;border-top:1px solid #1A2D4A;">
          <a href="https://gift-city-tracker.vercel.app"
            style="color:#C5A059;font-size:13px;text-decoration:none;">
            gift-city-tracker.vercel.app
          </a>
        </div>
      </div>
    </body>
    </html>
  `;
}
