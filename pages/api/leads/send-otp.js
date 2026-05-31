import { createClient } from '@supabase/supabase-js'
const { BrevoClient } = require('@getbrevo/brevo')

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function sendEmailBrevo(to, subject, html, text) {
  const client = new BrevoClient({
    apiKey: process.env.BREVO_API_KEY
  })

  const result = await client.transactionalEmails.sendTransacEmail({
    subject: subject,
    htmlContent: html,
    textContent: text,
    sender: {
      name: process.env.BREVO_FROM_NAME || 'Gift City Fund Tracker',
      email: process.env.BREVO_FROM_EMAIL || 'giftcitytracker@gmail.com'
    },
    to: [{ email: to }]
  })
  
  console.log('[OTP] Brevo result:', JSON.stringify(result))
  return result
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      error: 'Method not allowed' 
    })
  }

  const { name, email } = req.body

  if (!email || !email.includes('@') || 
      !email.includes('.')) {
    return res.status(400).json({ 
      error: 'Valid email required' 
    })
  }

  const cleanEmail = email.toLowerCase().trim()

  // Generate OTP
  const otp = Math.floor(
    100000 + Math.random() * 900000
  ).toString()
  
  const expiresAt = new Date(
    Date.now() + 10 * 60 * 1000
  ).toISOString()

  console.log(`[OTP] Request for: ${cleanEmail}`)
  console.log(`[OTP] NODE_ENV: ${process.env.NODE_ENV}`)
  console.log(`[OTP] BREVO_API_KEY exists: ${!!process.env.BREVO_API_KEY}`)

  try {
    // Save OTP to database
    const { error: dbError } = await supabase
      .from('leads')
      .upsert({
        email: cleanEmail,
        display_name: name || null,
        otp: otp,
        otp_expires_at: expiresAt,
        verified: false,
        source: 'website',
        otp_attempts: 0,
        otp_last_attempt: new Date().toISOString()
      }, { 
        onConflict: 'email',
        ignoreDuplicates: false
      })

    if (dbError) {
      console.error('[OTP] Supabase error:', dbError)
      return res.status(500).json({ 
        error: 'Database error: ' + dbError.message
      })
    }

    console.log('[OTP] Saved to DB successfully')

    // Send email
    if (process.env.NODE_ENV === 'development') {
      console.log(`[OTP DEV] Code for ${cleanEmail}: ${otp}`)
      return res.status(200).json({ 
        success: true,
        dev_otp: otp
      })
    }

    // Production - send real email via Brevo
    if (!process.env.BREVO_API_KEY) {
      console.error('[OTP] BREVO_API_KEY missing')
      return res.status(500).json({ 
        error: 'Email service not configured (API key missing)' 
      })
    }

    try {
      await sendEmailBrevo(
        cleanEmail,
        `${otp} is your Gift City Tracker code`,
        `
          <!DOCTYPE html>
          <html>
          <body style="margin:0;padding:20px;
            background:#060E1F;
            font-family:Arial,sans-serif;">
            <div style="max-width:480px;
              margin:0 auto;
              background:#0F1E35;
              border-radius:16px;
              padding:40px;
              border:1px solid #1A2D4A;">
              
              <h1 style="color:#C5A059;
                font-size:20px;
                margin:0 0 8px 0;">
                Gift City Fund Tracker
              </h1>
              
              <p style="color:#8A9BBB;
                font-size:14px;
                margin:0 0 32px 0;">
                Your verification code
              </p>

              <div style="background:#060E1F;
                border-radius:12px;
                padding:28px;
                text-align:center;
                margin-bottom:28px;">
                <div style="font-size:52px;
                  font-weight:900;
                  letter-spacing:16px;
                  color:#F0EDE6;">
                  ${otp}
                </div>
              </div>

              <p style="color:#8A9BBB;
                font-size:13px;
                text-align:center;
                margin:0 0 24px 0;">
                This code expires in 10 minutes.
                Do not share it with anyone.
              </p>

              <hr style="border:none;
                border-top:1px solid #1A2D4A;
                margin:24px 0;">

              <a href="https://gift-city-tracker.vercel.app"
                style="color:#C5A059;
                font-size:12px;
                text-decoration:none;">
                gift-city-tracker.vercel.app
              </a>
            </div>
          </body>
          </html>
        `,
        `Your Gift City Tracker OTP is: ${otp}. Valid for 10 minutes.`
      )
      console.log('[OTP] Email sent via Brevo')
      return res.status(200).json({ 
        success: true 
      })
    } catch (emailError) {
      console.error('[OTP] Brevo error:', emailError)
      const errorMsg = emailError.response?.data?.message || emailError.message || 'Unknown Brevo error'
      return res.status(500).json({ 
        error: 'Failed to send email: ' + errorMsg
      })
    }

  } catch (err) {
    console.error('[OTP] Unexpected error:', err)
    return res.status(500).json({ 
      error: err.message || 'Unknown error'
    })
  }
}
