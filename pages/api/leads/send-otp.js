import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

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
  console.log(`[OTP] RESEND_API_KEY exists: ${!!process.env.RESEND_API_KEY}`)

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

    // Production - send real email
    const resendKey = process.env.RESEND_API_KEY
    if (!resendKey) {
      console.error('[OTP] RESEND_API_KEY missing')
      return res.status(500).json({ 
        error: 'Email service not configured' 
      })
    }

    const resend = new Resend(resendKey)

    const fromEmail = process.env.RESEND_FROM_EMAIL || 
      'onboarding@resend.dev'
    const fromName = process.env.RESEND_FROM_NAME || 
      'Gift City Tracker'

    console.log(`[OTP] Sending from: ${fromEmail}`)
    console.log(`[OTP] Sending to: ${cleanEmail}`)

    const { data: emailData, error: emailError } = 
      await resend.emails.send({
        from: `${process.env.RESEND_FROM_NAME} <${process.env.RESEND_FROM_EMAIL}>`,
        to: cleanEmail,
        subject: `${otp} is your Gift City Tracker code`,
        html: `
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
        `
      })

    if (emailError) {
      console.error('[OTP] Resend error:', 
        JSON.stringify(emailError))
      return res.status(500).json({ 
        error: 'Failed to send email: ' + 
          (emailError.message || JSON.stringify(emailError))
      })
    }

    console.log('[OTP] Email sent:', emailData?.id)
    return res.status(200).json({ 
      success: true 
    })

  } catch (err) {
    console.error('[OTP] Unexpected error:', err)
    return res.status(500).json({ 
      error: err.message || 'Unknown error'
    })
  }
}
