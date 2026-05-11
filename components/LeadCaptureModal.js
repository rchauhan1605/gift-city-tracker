// components/LeadCaptureModal.js
// 3-step lead capture: Details → Email OTP → Thank you
//
// Fields collected:
//   - Name    (optional) — personalises OTP email & thank-you
//   - Email   (required) — OTP sent here via Resend.com
//   - Phone   (optional) — stored for future WhatsApp campaigns
//
// LocalStorage flags:
//   gcf_lead_captured  — set after successful verification, prevents re-showing
//   gcf_lead_dismissed — timestamp; modal re-shows after 7 days

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';

// ── Design tokens (match site palette) ───────────────────────────────────────
const C = {
  bg:     '#060E1F',
  card:   '#0F1E35',
  border: '#1A2D4A',
  text:   '#F0EDE6',
  muted:  '#8A9BBB',
  dim:    '#52617A',
  gold:   '#C5A059',
  red:    '#EF4444',
  green:  '#22C55E',
};

// ── Static style objects ──────────────────────────────────────────────────────
const overlay = {
  position:        'fixed',
  inset:           0,
  backgroundColor: 'rgba(0,0,0,0.80)',
  backdropFilter:  'blur(6px)',
  display:         'flex',
  alignItems:      'center',
  justifyContent:  'center',
  zIndex:          9999,
  padding:         '20px',
};

const modal = {
  backgroundColor: C.card,
  border:          `1px solid ${C.border}`,
  borderRadius:    '14px',
  width:           '100%',
  maxWidth:        '460px',
  padding:         '40px 36px 36px',
  position:        'relative',
  boxShadow:       '0 32px 64px rgba(0,0,0,0.55)',
  animation:       'gcfSlideUp 0.38s cubic-bezier(0.16,1,0.3,1) both',
};

const closeBtn = {
  position:   'absolute',
  top:        '14px',
  right:      '16px',
  background: 'none',
  border:     'none',
  color:      C.muted,
  fontSize:   '22px',
  lineHeight: 1,
  cursor:     'pointer',
  padding:    '4px 8px',
};

const pill = {
  display:         'inline-block',
  padding:         '3px 10px',
  borderRadius:    '20px',
  fontSize:        '10px',
  fontWeight:      700,
  letterSpacing:   '0.1em',
  textTransform:   'uppercase',
  backgroundColor: 'rgba(197,160,89,0.12)',
  color:           C.gold,
  marginBottom:    '14px',
};

const title = {
  fontFamily:   'Cormorant Garamond, Georgia, serif',
  fontSize:     '26px',
  fontWeight:   600,
  color:        C.text,
  margin:       '0 0 8px',
  lineHeight:   1.25,
};

const subtitle = {
  fontSize:     '14px',
  color:        C.muted,
  margin:       '0 0 28px',
  lineHeight:   1.65,
};

const fieldWrap = { marginBottom: '14px' };

const fieldLabel = {
  display:       'flex',
  alignItems:    'center',
  gap:           '6px',
  fontSize:      '11px',
  color:         C.muted,
  textTransform: 'uppercase',
  letterSpacing: '0.07em',
  marginBottom:  '6px',
};

const optTag = {
  fontSize:        '10px',
  color:           C.dim,
  backgroundColor: C.bg,
  padding:         '1px 6px',
  borderRadius:    '4px',
};

const inputBase = {
  width:           '100%',
  padding:         '13px 14px',
  backgroundColor: C.bg,
  border:          `1px solid ${C.border}`,
  borderRadius:    '7px',
  color:           C.text,
  fontSize:        '15px',
  outline:         'none',
  boxSizing:       'border-box',
  fontFamily:      'DM Sans, system-ui, sans-serif',
  transition:      'border-color 0.15s',
};

const primaryBtn = {
  width:           '100%',
  height:          '52px',
  backgroundColor: C.gold,
  color:           C.bg,
  border:          'none',
  borderRadius:    '7px',
  fontSize:        '15px',
  fontWeight:      700,
  cursor:          'pointer',
  marginTop:       '10px',
  display:         'flex',
  alignItems:      'center',
  justifyContent:  'center',
  gap:             '8px',
  letterSpacing:   '0.01em',
  transition:      'opacity 0.15s, transform 0.1s',
};

const ghostBtn = {
  width:        '100%',
  height:       '46px',
  background:   'transparent',
  border:       `1px solid ${C.border}`,
  borderRadius: '7px',
  color:        C.muted,
  fontSize:     '14px',
  cursor:       'pointer',
  marginTop:    '10px',
  transition:   'border-color 0.15s',
};

const errBox = {
  backgroundColor: 'rgba(239,68,68,0.08)',
  border:          '1px solid rgba(239,68,68,0.28)',
  borderRadius:    '7px',
  padding:         '10px 14px',
  marginBottom:    '16px',
  color:           C.red,
  fontSize:        '13px',
  lineHeight:      1.5,
};

const footNote = {
  fontSize:  '11px',
  color:     C.dim,
  textAlign: 'center',
  marginTop: '14px',
};

// OTP step
const otpHint = {
  fontSize:     '14px',
  color:        C.muted,
  textAlign:    'center',
  marginBottom: '26px',
  lineHeight:   1.6,
};

const otpGrid = {
  display:             'grid',
  gridTemplateColumns: 'repeat(6,1fr)',
  gap:                 '10px',
  marginBottom:        '22px',
};

const otpBoxBase = {
  width:           '100%',
  height:          '60px',
  backgroundColor: C.bg,
  border:          `1px solid ${C.border}`,
  borderRadius:    '8px',
  color:           C.gold,
  fontSize:        '26px',
  fontWeight:      700,
  textAlign:       'center',
  outline:         'none',
  fontFamily:      '"Courier New", monospace',
  transition:      'border-color 0.15s',
};

const resendRow = {
  textAlign: 'center',
  fontSize:  '13px',
  color:     C.muted,
  marginTop: '18px',
};

const backLink = {
  display:        'block',
  textAlign:      'center',
  fontSize:       '13px',
  color:          C.dim,
  marginTop:      '14px',
  cursor:         'pointer',
  textDecoration: 'underline',
};

// Thanks step
const checkRing = {
  width:           '64px',
  height:          '64px',
  borderRadius:    '50%',
  backgroundColor: 'rgba(34,197,94,0.09)',
  border:          '1px solid rgba(34,197,94,0.22)',
  display:         'flex',
  alignItems:      'center',
  justifyContent:  'center',
  fontSize:        '28px',
  margin:          '0 auto 24px',
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function LeadCaptureModal() {
  const router = useRouter();
  const [show,    setShow]    = useState(false);
  const [step,    setStep]    = useState('details'); // details | otp | thanks

  const [name,    setName]    = useState('');
  const [email,   setEmail]   = useState('');
  const [phone,   setPhone]   = useState('');

  const [otp,     setOtp]     = useState(['', '', '', '', '', '']);
  const otpRefs               = useRef([]);

  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [timer,   setTimer]   = useState(30);

  // OTP input focus states
  const [focused, setFocused] = useState(null);

  // ── Show logic: 2-second delay, skip /admin, respect localStorage ──────────
  useEffect(() => {
    if (router.pathname.startsWith('/admin')) return;

    const captured  = localStorage.getItem('gcf_lead_captured');
    const dismissed = localStorage.getItem('gcf_lead_dismissed');
    const sevenDays = 7 * 24 * 60 * 60 * 1000;

    if (captured) return;
    if (dismissed && Date.now() - parseInt(dismissed, 10) < sevenDays) return;

    const t = setTimeout(() => setShow(true), 2000);
    return () => clearTimeout(t);
  }, [router.pathname]);

  // ── OTP countdown ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (step !== 'otp' || timer <= 0) return;
    const iv = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(iv);
  }, [step, timer]);

  // ── Auto-submit when all 6 digits filled ───────────────────────────────────
  useEffect(() => {
    if (otp.every(d => d !== '')) handleVerifyOTP();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const dismiss = () => {
    localStorage.setItem('gcf_lead_dismissed', String(Date.now()));
    setShow(false);
  };

  // ── Step 1 → send OTP ──────────────────────────────────────────────────────
  const handleSendOTP = async (e) => {
    if (e) e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone && !/^[6-9]\d{9}$/.test(phone)) {
      setError('Mobile number must be 10 digits starting with 6–9.');
      return;
    }

    setLoading(true);
    try {
      const res  = await fetch('/api/leads/send-otp', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          name:  name.trim() || null,
          email: cleanEmail,
          phone: phone || null,
        }),
      });
      const data = await res.json();

      if (data.alreadyRegistered) {
        localStorage.setItem('gcf_lead_captured', 'true');
        setShow(false);
        return;
      }
      if (res.ok) {
        setStep('otp');
        setTimer(30);
        setOtp(['', '', '', '', '', '']);
        setTimeout(() => otpRefs.current[0]?.focus(), 80);
      } else {
        setError(data.error || 'Failed to send OTP. Please try again.');
      }
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2 → verify OTP ────────────────────────────────────────────────────
  const handleVerifyOTP = async (e) => {
    if (e) e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length < 6) return;

    setLoading(true);
    setError('');
    try {
      const res  = await fetch('/api/leads/verify-otp', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: email.trim().toLowerCase(), otp: fullOtp }),
      });
      const data = await res.json();

      if (res.ok) {
        setStep('thanks');
        localStorage.setItem('gcf_lead_captured', 'true');
        setTimeout(() => setShow(false), 7000);
      } else {
        setError(data.error || 'Incorrect code. Please try again.');
        setOtp(['', '', '', '', '', '']);
        setTimeout(() => otpRefs.current[0]?.focus(), 50);
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── OTP input helpers ──────────────────────────────────────────────────────
  const onOtpChange = (idx, val) => {
    if (!/^\d*$/.test(val)) return;
    const next  = [...otp];
    next[idx]   = val.slice(-1);
    setOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const onOtpKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const onOtpPaste = (e) => {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!digits) return;
    const next = Array(6).fill('');
    digits.split('').forEach((d, i) => { next[i] = d; });
    setOtp(next);
    otpRefs.current[Math.min(digits.length, 5)]?.focus();
  };

  if (!show) return null;

  // Mask email for OTP screen: ra***@gmail.com
  const [local = '', domain = ''] = email.split('@');
  const maskedEmail = local.length <= 2
    ? `${local}***@${domain}`
    : `${local.slice(0, 2)}***@${domain}`;

  const firstName = name ? name.trim().split(' ')[0] : null;

  return (
    <div style={overlay} onClick={e => e.target === e.currentTarget && dismiss()}>

      {/* Keyframe injected once */}
      <style>{`
        @keyframes gcfSlideUp {
          from { opacity: 0; transform: translateY(22px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .gcf-input:focus  { border-color: #C5A059 !important; }
        .gcf-otpbox:focus { border-color: #C5A059 !important; }
        .gcf-btn-primary:hover:not(:disabled) { opacity: 0.88; transform: translateY(-1px); }
        .gcf-btn-primary:active:not(:disabled){ transform: translateY(0); }
        .gcf-btn-ghost:hover  { border-color: #8A9BBB !important; }
      `}</style>

      <div style={modal}>
        <button style={closeBtn} onClick={dismiss} aria-label="Close">×</button>

        {/* ══ STEP 1: Details ═════════════════════════════════════════════════ */}
        {step === 'details' && (
          <form onSubmit={handleSendOTP} noValidate>
            <div style={pill}>Free · No spam · Unsubscribe anytime</div>
            <h2 style={title}>Stay Updated on GIFT City Funds</h2>
            <p style={subtitle}>
              Get NAV alerts, expert insights, and new fund launches delivered
              straight to your inbox. Free forever.
            </p>

            {error && <div style={errBox}>{error}</div>}

            {/* Name */}
            <div style={fieldWrap}>
              <div style={fieldLabel}>
                Your Name <span style={optTag}>optional</span>
              </div>
              <input
                className="gcf-input"
                type="text"
                placeholder="e.g. Rahul Chauhan"
                value={name}
                onChange={e => setName(e.target.value)}
                style={inputBase}
                autoComplete="name"
              />
            </div>

            {/* Email */}
            <div style={fieldWrap}>
              <div style={fieldLabel}>Email Address</div>
              <input
                className="gcf-input"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={inputBase}
                autoComplete="email"
                autoFocus
                required
              />
            </div>

            {/* Phone */}
            <div style={fieldWrap}>
              <div style={fieldLabel}>
                WhatsApp Number <span style={optTag}>optional</span>
              </div>
              <input
                className="gcf-input"
                type="tel"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                style={inputBase}
                autoComplete="tel"
                maxLength={10}
                inputMode="numeric"
              />
            </div>

            <button
              type="submit"
              className="gcf-btn-primary"
              disabled={loading}
              style={{ ...primaryBtn, opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'Sending…' : '✉ Send Verification Code'}
            </button>

            <p style={footNote}>
              We'll email you a 6-digit code to confirm your address.
              We never sell your data or send spam.
            </p>
          </form>
        )}

        {/* ══ STEP 2: OTP ═════════════════════════════════════════════════════ */}
        {step === 'otp' && (
          <div>
            <div style={pill}>Check your inbox</div>
            <h2 style={title}>Enter Verification Code</h2>
            <p style={otpHint}>
              We sent a 6-digit code to{' '}
              <strong style={{ color: C.gold }}>{maskedEmail}</strong>
              <br />
              <span style={{ fontSize: '12px', color: C.dim }}>
                Check spam / promotions if you don't see it within a minute.
              </span>
            </p>

            {error && <div style={errBox}>{error}</div>}

            <div style={otpGrid} onPaste={onOtpPaste}>
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  className="gcf-otpbox"
                  ref={el => (otpRefs.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={e => onOtpChange(idx, e.target.value)}
                  onKeyDown={e => onOtpKeyDown(idx, e)}
                  style={otpBoxBase}
                  autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                />
              ))}
            </div>

            <button
              className="gcf-btn-primary"
              onClick={handleVerifyOTP}
              disabled={loading || otp.join('').length < 6}
              style={{
                ...primaryBtn,
                opacity: (loading || otp.join('').length < 6) ? 0.6 : 1,
              }}
            >
              {loading ? 'Verifying…' : 'Verify & Continue →'}
            </button>

            <div style={resendRow}>
              {timer > 0 ? (
                `Resend in 0:${String(timer).padStart(2, '0')}`
              ) : (
                <>
                  Didn't receive it?{' '}
                  <span
                    style={{ color: C.gold, cursor: 'pointer', fontWeight: 600, textDecoration: 'underline' }}
                    onClick={handleSendOTP}
                  >
                    Resend code
                  </span>
                </>
              )}
            </div>

            <span style={backLink} onClick={() => setStep('details')}>
              ← Change email address
            </span>
          </div>
        )}

        {/* ══ STEP 3: Thank you ═══════════════════════════════════════════════ */}
        {step === 'thanks' && (
          <div style={{ textAlign: 'center' }}>
            <div style={checkRing}>✓</div>
            <h2 style={{ ...title, textAlign: 'center', fontSize: '24px' }}>
              {firstName ? `You're all set, ${firstName}!` : "You're all set!"}
            </h2>
            <p style={{ ...subtitle, textAlign: 'center' }}>
              We'll notify you when NAVs update and when new GIFT City funds
              launch. Want to speak with a global investment advisor now?
            </p>

            <button
              className="gcf-btn-primary"
              style={primaryBtn}
              onClick={() =>
                window.open(
                  'https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment',
                  '_blank'
                )
              }
            >
              Book Free Consultation →
            </button>

            <button
              className="gcf-btn-ghost"
              style={ghostBtn}
              onClick={() => setShow(false)}
            >
              Continue Browsing
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
