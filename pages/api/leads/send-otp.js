// pages/api/leads/send-otp.js
// OTP delivery via Resend.com (email) — free tier: 3000 emails/month
// Primary identifier: email (required, unique)
// Phone: optional, stored for future WhatsApp campaigns
// Name: optional, personalises the OTP email

import { getAdminClient } from '../../../lib/supabase';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email, phone } = req.body;

  // ── Validation ─────────────────────────────────────────────────────────────
  if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    return res.status(400).json({ error: 'A valid email address is required' });
  }
  if (phone && !/^[6-9]\d{9}$/.test(phone)) {
    return res.status(400).json({ error: 'Phone must be a valid 10-digit Indian mobile number' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const supabase   = getAdminClient();
  const now        = new Date();
  const tenMinsAgo = new Date(now.getTime() - 10 * 60 * 1000);

  try {
    // ── Fetch existing lead for rate-limit check ────────────────────────────
    const { data: lead, error: fetchError } = await supabase
      .from('leads')
      .select('*')
      .eq('email', cleanEmail)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') throw fetchError; // PGRST116 = no row

    let attempts = 0;

    if (lead) {
      // Already verified — silently close the modal on the frontend
      if (lead.verified) {
        return res.status(200).json({ alreadyRegistered: true });
      }

      // Rate limit: max 3 OTP requests per 10-minute window
      const lastAttemptStr = lead.otp_last_attempt
        ? (lead.otp_last_attempt.endsWith('Z') ? lead.otp_last_attempt : `${lead.otp_last_attempt}Z`)
        : null;
      const lastAttempt = lastAttemptStr ? new Date(lastAttemptStr) : null;

      if (lastAttempt && lastAttempt > tenMinsAgo) {
        if ((lead.otp_attempts || 0) >= 3) {
          return res.status(429).json({ error: 'Too many requests. Please try again in 10 minutes.' });
        }
        attempts = (lead.otp_attempts || 0) + 1;
      } else {
        attempts = 1; // reset window
      }
    } else {
      attempts = 1;
    }

    // ── Generate OTP ────────────────────────────────────────────────────────
    const otp       = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000); // 10-min expiry

    // ── Upsert lead record ──────────────────────────────────────────────────
    const { error: upsertError } = await supabase
      .from('leads')
      .upsert({
        email:            cleanEmail,
        name:             (name && name.trim()) || (lead ? lead.name : null),
        phone:            phone || (lead ? lead.phone : null),
        otp,
        otp_expires_at:   expiresAt.toISOString(),
        otp_attempts:     attempts,
        otp_last_attempt: now.toISOString(),
        last_seen_at:     now.toISOString(),
        visit_count:      lead ? (lead.visit_count + 1) : 1,
        source:           'website',
      }, { onConflict: 'email' });

    if (upsertError) throw upsertError;

    // ── Send OTP email via Resend.com ───────────────────────────────────────
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
      // Dev fallback when no key is set — log OTP to terminal
      console.log('══════════════════════════════════════');
      console.log(`DEV — OTP for ${cleanEmail} : ${otp}`);
      console.log('══════════════════════════════════════');
    } else {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
      const fromName  = process.env.RESEND_FROM_NAME  || 'GIFT City Fund Tracker';
      const displayName = name ? name.split(' ')[0] : null;

      const emailRes = await fetch('https://api.resend.com/emails', {
        method:  'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type':  'application/json',
        },
        body: JSON.stringify({
          from:    `${fromName} <${fromEmail}>`,
          to:      [cleanEmail],
          subject: `${otp} — Your GIFT City Tracker Verification Code`,
          html:    buildOtpEmail(otp, displayName),
          text:    `Your GIFT City Fund Tracker OTP is: ${otp}\n\nValid for 10 minutes. Do not share it with anyone.`,
        }),
      });

      const emailData = await emailRes.json();

      if (!emailRes.ok) {
        console.error('Resend API error:', JSON.stringify(emailData));
        return res.status(500).json({ error: 'Failed to send OTP email. Please try again.' });
      }

      console.log('OTP email sent. Resend ID:', emailData.id);
    }

    return res.status(200).json({ success: true, message: 'OTP sent to email' });

  } catch (err) {
    console.error('Send OTP Error:', err);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}

// ── Branded HTML email template ─────────────────────────────────────────────
function buildOtpEmail(otp, firstName) {
  const greeting = firstName ? `Hi ${firstName},` : 'Hello,';
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Your GIFT City Tracker OTP</title>
</head>
<body style="margin:0;padding:0;background:#060E1F;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#060E1F;padding:48px 16px;">
    <tr><td align="center">

      <table width="480" cellpadding="0" cellspacing="0"
        style="background:#0F1E35;border:1px solid #1A2D4A;border-radius:12px;overflow:hidden;max-width:480px;width:100%;">

        <!-- Header -->
        <tr>
          <td style="background:#0A1628;padding:24px 32px;border-bottom:1px solid #1A2D4A;">
            <p style="margin:0;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:#8A9BBB;">
              GIFT City Outbound Fund Tracker
            </p>
            <p style="margin:6px 0 0;font-family:Georgia,serif;font-size:22px;font-weight:600;color:#C5A059;">
              Thefynprint
            </p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:40px 32px;">
            <p style="margin:0 0 6px;font-size:15px;color:#F0EDE6;">${greeting}</p>
            <p style="margin:0 0 32px;font-size:14px;color:#8A9BBB;line-height:1.7;">
              Use the verification code below to complete your sign-up for
              NAV updates and new fund alerts from the GIFT City Fund Tracker.
            </p>

            <!-- OTP block -->
            <div style="background:#060E1F;border:1px solid #1A2D4A;border-radius:10px;
                        padding:32px 24px;text-align:center;margin-bottom:32px;">
              <p style="margin:0 0 10px;font-size:11px;letter-spacing:0.12em;
                        text-transform:uppercase;color:#8A9BBB;">Your one-time code</p>
              <p style="margin:0;font-size:52px;font-weight:700;letter-spacing:14px;
                        color:#C5A059;font-family:'Courier New',Courier,monospace;
                        line-height:1;">${otp}</p>
              <p style="margin:14px 0 0;font-size:12px;color:#52617A;">
                Expires in 10 minutes &nbsp;·&nbsp; Do not share this code
              </p>
            </div>

            <p style="margin:0;font-size:13px;color:#52617A;line-height:1.6;">
              If you didn't request this, you can safely ignore this email.
              No account will be created.
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#0A1628;padding:20px 32px;border-top:1px solid #1A2D4A;">
            <p style="margin:0;font-size:12px;color:#52617A;text-align:center;">
              © 2025 Thefynprint &nbsp;·&nbsp; GIFT City Outbound Fund Tracker<br/>
              <a href="https://gift-city-tracker.vercel.app"
                 style="color:#C5A059;text-decoration:none;">
                gift-city-tracker.vercel.app
              </a>
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
