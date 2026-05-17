// components/LeadCaptureModal.js - v2.0 Released
// NOTE: This file must ONLY be loaded client-side (dynamic import with ssr:false in _app.js).
// It touches localStorage and window which do not exist on the server.
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { getStoredUser, storeUser, needsReVerification } from '../lib/userIdentity';

// ── Design tokens ─────────────────────────────────────────────────────────────
const C = {
  bg:    '#060E1F',
  card:  '#0F1E35',
  brd:   '#1A2D4A',
  text:  '#F0EDE6',
  muted: '#8A9BBB',
  dim:   '#52617A',
  gold:  '#C5A059',
  red:   '#EF4444',
  green: '#22C55E',
};

// ── Styles ────────────────────────────────────────────────────────────────────
const S = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '20px',
  },
  modal: {
    backgroundColor: '#0F1E35',
    border: '1px solid #1A2D4A',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '440px',
    padding: '40px 36px',
    position: 'relative',
    boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
    animation: 'gcfSlideIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
    maxHeight: 'calc(100vh - 40px)',
    overflowY: 'auto',
  },
  closeBtn: {
    position: 'absolute', top: '14px', right: '14px',
    background: 'none', border: 'none',
    color: C.muted, fontSize: '24px', lineHeight: 1,
    cursor: 'pointer', padding: '4px 8px', zIndex: 10,
  },
  title: {
    fontFamily: 'DM Sans, system-ui, sans-serif',
    fontSize: '22px', fontWeight: 700,
    color: C.text, margin: '0 0 8px',
  },
  sub: {
    fontSize: '15px', color: C.muted,
    margin: '0 0 24px', lineHeight: 1.6,
  },
  input: {
    width: '100%', padding: '13px 16px',
    backgroundColor: C.bg, border: `1px solid ${C.brd}`,
    borderRadius: '10px', color: C.text,
    fontSize: '15px', outline: 'none',
    boxSizing: 'border-box', transition: 'border-color 0.2s',
  },
  btn: {
    width: '100%', height: '52px',
    backgroundColor: C.gold, color: C.bg,
    border: 'none', borderRadius: '10px',
    fontSize: '16px', fontWeight: 700,
    cursor: 'pointer', marginTop: '12px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'opacity 0.2s',
  },
  otpGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(6,1fr)',
    gap: '8px', marginBottom: '20px',
  },
  otpBox: {
    width: '100%', height: '54px',
    backgroundColor: C.bg, border: `1px solid ${C.brd}`,
    borderRadius: '10px', color: C.gold,
    fontSize: '24px', fontWeight: 700,
    textAlign: 'center', outline: 'none',
  },
  pill: {
    display: 'flex', gap: '8px',
    margin: '14px 0 20px',
    flexWrap: 'wrap',
  },
  pillItem: {
    fontSize: '11px', fontWeight: 600,
    color: C.muted, border: `1px solid ${C.brd}`,
    backgroundColor: 'rgba(26,45,74,0.5)',
    padding: '4px 10px', borderRadius: '20px',
  },
};

export default function LeadCaptureModal() {
  const router = useRouter();

  const [show,    setShow]    = useState(false);
  const [mode,    setMode]    = useState('new');      // new | re-verify | welcome
  const [step,    setStep]    = useState('details');  // details | otp | onboarding
  const [user,    setUser]    = useState(null);

  const [name,    setName]    = useState('');
  const [email,   setEmail]   = useState('');
  const [otp,     setOtp]     = useState(['','','','','','']);
  const otpRefs               = useRef([]);

  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [timer,    setTimer]    = useState(30);
  const [attempts, setAttempts] = useState(0);

  // ── Debug helper ──────────────────────────────────────────────────────────
  const debugModal = () => {
    console.log('gcf_lead_captured:', localStorage.getItem('gcf_lead_captured'));
    console.log('gcf_lead_dismissed:', localStorage.getItem('gcf_lead_dismissed'));
    console.log('gcf_user:', localStorage.getItem('gcf_user'));
  };

  // ── Main initialisation — runs only client-side ───────────────────────────
  useEffect(() => {
    console.log('=== MODAL DEBUG ===')
    console.log('pathname:', router.pathname)
    
    if (router.pathname.startsWith('/admin')) {
      console.log('BLOCKED: admin page')
      return
    }
    
    const storedUser = getStoredUser()
    console.log('storedUser:', storedUser)
    
    const dismissed = localStorage.getItem('gcf_lead_dismissed')
    console.log('dismissed timestamp:', dismissed)
    
    if (dismissed) {
      const threeDays = 3 * 24 * 60 * 60 * 1000
      const timeSince = Date.now() - parseInt(dismissed)
      console.log('time since dismiss (ms):', timeSince)
      if (timeSince < threeDays) {
        console.warn('⚠️ MODAL BLOCKED: Dismissed recently. Clear localStorage or open an Incognito window to reset for testing!')
        return
      }
    }
    
    const captured = localStorage.getItem('gcf_lead_captured')
    console.log('captured:', captured)
    
    if (captured) {
      console.warn('⚠️ MODAL BLOCKED: Already registered. Clear localStorage or open an Incognito window to reset for testing!')
      return
    }
    
    if (!storedUser) {
      // 1st time users: Show register pop-up after 5 seconds
      console.log('STARTING 5 second register timer for new user...')
      setMode('new')
      const timer = setTimeout(() => {
        console.log('TIMER FIRED: showing registration modal now')
        setShow(true)
      }, 5000)
      return () => clearTimeout(timer)
    } else {
      // Registered users: Show log in pop-up after 20 seconds
      console.log('STARTING 20 second login timer for registered user...')
      setMode('re-verify')
      setEmail(storedUser.email)
      setName(storedUser.name || '')
      const timer = setTimeout(() => {
        console.log('TIMER FIRED: showing login modal now')
        setShow(true)
      }, 20000)
      return () => clearTimeout(timer)
    }
  }, [router.pathname])

  // ── Auto-close for 1st time users after 40 seconds ────────────────────────
  useEffect(() => {
    if (show && mode === 'new' && step === 'details') {
      console.log('New user registration modal shown: starting 40s auto-dismiss timer...')
      const autoCloseTimer = setTimeout(() => {
        console.log('40s Auto-dismiss timer fired: closing modal');
        dismiss();
      }, 40000);
      return () => clearTimeout(autoCloseTimer);
    }
  }, [show, mode, step]);

  // ── Listen for manual open requests (e.g. from wishlist heart) ────────────
  useEffect(() => {
    const handleManualOpen = () => {
      console.log('Manual open event received');
      setStep('details');
      setMode('new');
      setShow(true);
    };
    window.addEventListener('gcf-open-modal', handleManualOpen);
    return () => window.removeEventListener('gcf-open-modal', handleManualOpen);
  }, []);

  // ── Listen for imperative trigger from Header "Sign In" ───────────────────
  useEffect(() => {
    const open = () => { setStep('details'); setMode('new'); setShow(true); };
    window.addEventListener('gcf-show-modal', open);
    return () => window.removeEventListener('gcf-show-modal', open);
  }, []);

  // ── OTP resend countdown ──────────────────────────────────────────────────
  useEffect(() => {
    if (step !== 'otp' || timer <= 0) return;
    const iv = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(iv);
  }, [step, timer]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const dismiss = () => {
    localStorage.setItem('gcf_lead_dismissed', String(Date.now()));
    setShow(false);
    setStep('details');
    setOtp(['','','','','','']);
    setError('');
  };

  const handleSendOTP = async (e) => {
    if (e) e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/leads/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, mode }),
      });
      if (res.ok) {
        setStep('otp');
        setTimer(30);
        setTimeout(() => otpRefs.current[0]?.focus(), 100);
      } else {
        const d = await res.json();
        setError(d.error || 'Failed to send code. Try again.');
      }
    } catch {
      setError('Network error. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/leads/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp: otp.join('') }),
      });
      const d = await res.json();
      if (res.ok) {
        const saved = storeUser(d.user || { email, name });
        setUser(saved);
        // dispatch so Header re-reads localStorage and shows avatar
        window.dispatchEvent(new CustomEvent('gcf-user-updated'));
        if (mode === 'new') {
          setStep('onboarding');
          setTimeout(() => setShow(false), 5000);
        } else {
          setShow(false);
        }
      } else {
        const n = attempts + 1;
        setAttempts(n);
        setError(n >= 3 ? 'Too many attempts. Request a new code.' : 'Wrong code. Try again.');
        setOtp(['','','','','','']);
        otpRefs.current[0]?.focus();
      }
    } catch {
      setError('Verification failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const onOtpKey = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const onOtpChange = (idx, val) => {
    if (attempts >= 3) return;
    const next = [...otp];
    next[idx] = val.slice(-1);           // keep only last typed digit
    setOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  // ── Welcome Back Pill (returning verified users) ──────────────────────────
  if (mode === 'welcome' && show) {
    return (
      <div
        style={{
          position: 'fixed', top: '76px', right: '20px',
          backgroundColor: C.gold, color: C.bg,
          padding: '10px 22px', borderRadius: '40px',
          fontWeight: 700, fontSize: '14px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
          zIndex: 10000, cursor: 'pointer',
          animation: 'gcfPillFade 3s ease forwards',
          display: 'flex', alignItems: 'center', gap: '6px',
        }}
        onClick={() => window.dispatchEvent(new CustomEvent('open-sidebar'))}
      >
        Welcome back, {user?.name?.split(' ')[0]}
        <style>{`
          @keyframes gcfPillFade {
            0%   { opacity: 0; transform: translateY(-12px); }
            12%  { opacity: 1; transform: translateY(0); }
            85%  { opacity: 1; transform: translateY(0); }
            100% { opacity: 0; transform: translateY(-12px); }
          }
        `}</style>
      </div>
    );
  }

  // ── Nothing to render ─────────────────────────────────────────────────────
  if (!show && step !== 'onboarding') return null;

  // ── Main modal ────────────────────────────────────────────────────────────
  return (
    <div style={S.overlay}>
      <style>{`
        @keyframes gcfSlideIn {
          from { opacity: 0; transform: translateY(20px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0)    scale(1); }
        }
        .gcf-inp:focus { border-color: ${C.gold} !important; box-shadow: 0 0 0 2px rgba(197,160,89,0.15); }
        @media (max-width: 480px) {
          #gcf-modal-box {
            max-width: calc(100vw - 40px) !important;
            padding: 32px 24px !important;
            border-radius: 16px !important;
          }
        }
        @media (max-height: 520px) {
          #gcf-modal-box {
            padding: 20px 24px !important;
            max-height: 95vh !important;
          }
          .gcf-modal-title {
            font-size: 18px !important;
            margin-bottom: 4px !important;
          }
          .gcf-modal-sub {
            font-size: 13px !important;
            margin-bottom: 12px !important;
          }
        }
      `}</style>

      <div id="gcf-modal-box" style={S.modal}>
        {/* ✕ close - always show close button for high-trust voluntary engagement */}
        <button style={S.closeBtn} onClick={dismiss} aria-label="Close">×</button>

        {/* ── DETAILS STEP ── */}
        {step === 'details' && (
          <div>
            <h2 style={S.title} className="gcf-modal-title">
              {mode === 're-verify'
                ? `Welcome back, ${name.split(' ')[0] || 'there'}`
                : 'Track GIFT City Funds'}
            </h2>
            <p style={S.sub} className="gcf-modal-sub">
              {mode === 're-verify'
                ? 'Quick verify to access your watchlist.'
                : 'Save funds, get NAV alerts, and stay ahead of the market.'}
            </p>

            {error && (
              <div style={{ color: C.red, fontSize: '13px', marginBottom: '14px', fontWeight: 500 }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSendOTP}>
              {mode === 'new' && (
                <div style={{ marginBottom: '10px' }}>
                  <input
                    className="gcf-inp" style={S.input}
                    placeholder="Your name (optional)"
                    value={name} onChange={e => setName(e.target.value)}
                    autoComplete="name"
                  />
                </div>
              )}

              <div style={{ marginBottom: '6px' }}>
                <input
                  className="gcf-inp"
                  style={mode === 're-verify' ? { ...S.input, opacity: 0.65 } : S.input}
                  placeholder="Email address"
                  type="email" required
                  value={email} onChange={e => setEmail(e.target.value)}
                  disabled={mode === 're-verify'}
                  autoComplete="email"
                />
              </div>

              {/* benefit pills — new users only */}
              {mode === 'new' && (
                <div style={S.pill}>
                  <span style={S.pillItem}>● NAV Alerts</span>
                  <span style={S.pillItem}>● Allocation Updates</span>
                  <span style={S.pillItem}>● Regulatory Insights</span>
                </div>
              )}

              <button type="submit" style={S.btn} disabled={loading}>
                {loading ? 'Sending code…' : 'Get Started →'}
              </button>
            </form>

            <p style={{ fontSize: '11px', color: C.dim, textAlign: 'center', marginTop: '14px', marginBottom: '8px' }}>
              Free. No spam. Unsubscribe anytime.
            </p>
            <div style={{ textAlign: 'center', marginTop: '12px' }}>
              <button
                type="button"
                onClick={dismiss}
                style={{ background: 'none', border: 'none', color: C.gold, fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Explore funds first
              </button>
            </div>
          </div>
        )}

        {/* ── OTP STEP ── */}
        {step === 'otp' && (
          <div>
            <h2 style={S.title} className="gcf-modal-title">Check your inbox</h2>
            <p style={S.sub} className="gcf-modal-sub">
              We sent a 6-digit code to{' '}
              <span style={{ color: C.text, fontWeight: 600 }}>{email}</span>
            </p>

            {error && (
              <div style={{ color: C.red, fontSize: '13px', marginBottom: '14px', fontWeight: 500 }}>
                {error}
              </div>
            )}

            <div style={S.otpGrid}>
              {otp.map((d, idx) => (
                <input
                  key={idx}
                  ref={el => (otpRefs.current[idx] = el)}
                  style={S.otpBox}
                  value={d}
                  inputMode="numeric"
                  maxLength={1}
                  disabled={attempts >= 3}
                  onChange={e => onOtpChange(idx, e.target.value)}
                  onKeyDown={e => onOtpKey(idx, e)}
                />
              ))}
            </div>

            <button
              onClick={handleVerifyOTP}
              style={{ ...S.btn, opacity: (loading || otp.some(d => !d) || attempts >= 3) ? 0.6 : 1 }}
              disabled={loading || otp.some(d => !d) || attempts >= 3}
            >
              {loading ? 'Verifying…' : 'Verify & Continue →'}
            </button>

            <div style={{ marginTop: '18px', textAlign: 'center', fontSize: '14px' }}>
              {timer > 0
                ? <span style={{ color: C.dim }}>Resend code in {timer}s</span>
                : (
                  <button
                    onClick={handleSendOTP}
                    style={{ background: 'none', border: 'none', color: C.gold, fontWeight: 600, cursor: 'pointer', fontSize: '14px' }}
                  >
                    Resend OTP
                  </button>
                )
              }
              <div style={{ marginTop: '10px' }}>
                <button
                  onClick={() => { setStep('details'); setOtp(['','','','','','']); setError(''); }}
                  style={{ background: 'none', border: 'none', color: C.muted, fontSize: '13px', cursor: 'pointer' }}
                >
                  ← Use a different email
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── ONBOARDING STEP (new users only, auto-closes after 5 s) ── */}
        {step === 'onboarding' && (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            {/* green checkmark circle */}
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              backgroundColor: 'rgba(34,197,94,0.12)',
              border: `2px solid ${C.green}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 20px',
            }}>
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={C.green} strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>

            <h2 style={S.title} className="gcf-modal-title">You're all set, {user?.name?.split(' ')[0] || 'there'}!</h2>
            <p style={S.sub} className="gcf-modal-sub">Bookmark any fund card using the heart icon to save it to your private portfolio.</p>

            {/* bouncing arrow hint */}
            <div style={{ marginBottom: '24px', animation: 'gcfBounce 1.8s ease-in-out infinite' }}>
              <p style={{ color: C.gold, fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                Fund cards are located below
              </p>
            </div>

            <a
              href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
              target="_blank" rel="noopener noreferrer"
              style={{ ...S.btn, textDecoration: 'none', display: 'flex' }}
            >
              Schedule Advisory Consultation
            </a>

            <p style={{ fontSize: '11px', color: C.dim, marginTop: '16px' }}>
              This window closes automatically in a few seconds.
            </p>

            <style>{`
              @keyframes gcfBounce {
                0%, 100% { transform: translateY(0); }
                50%       { transform: translateY(6px); }
              }
            `}</style>
          </div>
        )}
      </div>
    </div>
  );
}
