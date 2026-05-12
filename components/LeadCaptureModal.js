// components/LeadCaptureModal.js
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { getStoredUser, storeUser, needsReVerification } from '../lib/userIdentity';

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
  backgroundColor: 'rgba(0,0,0,0.60)',
  backdropFilter:  'blur(6px)',
  display:         'flex',
  alignItems:      'flex-end', 
  justifyContent:  'flex-end', 
  zIndex:          9999,
  padding:         '24px',
};

const modalContainer = {
  backgroundColor: C.card,
  border:          `1px solid ${C.border}`,
  borderRadius:    '18px',
  width:           '100%',
  maxWidth:        '420px',
  padding:         '32px 28px',
  position:        'relative',
  boxShadow:       '0 25px 50px -12px rgba(0,0,0,0.5)',
  animation:       'gcfSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both',
};

const closeBtn = {
  position:   'absolute',
  top:        '16px',
  right:      '16px',
  background: 'none',
  border:     'none',
  color:      C.muted,
  fontSize:   '24px',
  lineHeight: 1,
  cursor:     'pointer',
  padding:    '4px',
  zIndex:     10,
};

const title = {
  fontFamily:   'DM Sans, system-ui, sans-serif',
  fontSize:     '22px',
  fontWeight:   700,
  color:        C.text,
  margin:       '0 0 8px',
};

const subtitle = {
  fontSize:     '15px',
  color:        C.muted,
  margin:       '0 0 24px',
  lineHeight:   1.6,
};

const inputBase = {
  width:           '100%',
  padding:         '14px 16px',
  backgroundColor: C.bg,
  border:          `1px solid ${C.border}`,
  borderRadius:    '10px',
  color:           C.text,
  fontSize:        '15px',
  outline:         'none',
  boxSizing:       'border-box',
  transition:      'border-color 0.2s',
};

const primaryBtn = {
  width:           '100%',
  height:          '54px',
  backgroundColor: C.gold,
  color:           C.bg,
  border:          'none',
  borderRadius:    '10px',
  fontSize:        '16px',
  fontWeight:      700,
  cursor:          'pointer',
  marginTop:       '12px',
  display:         'flex',
  alignItems:      'center',
  justifyContent:  'center',
  transition:      'all 0.2s',
};

const otpGrid = {
  display:             'grid',
  gridTemplateColumns: 'repeat(6,1fr)',
  gap:                 '10px',
  marginBottom:        '20px',
};

const otpBox = {
  width:           '100%',
  height:          '54px',
  backgroundColor: C.bg,
  border:          `1px solid ${C.border}`,
  borderRadius:    '10px',
  color:           C.gold,
  fontSize:        '24px',
  fontWeight:      700,
  textAlign:       'center',
  outline:         'none',
};

export default function LeadCaptureModal() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [mode, setMode] = useState('new'); // new | re-verify | welcome
  const [step, setStep] = useState('details'); // details | otp | onboarding
  const [user, setUser] = useState(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(30);
  const [resendDisabled, setResendDisabled] = useState(true);
  const [attempts, setAttempts] = useState(0);

  // ── Initialization ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (router.pathname.startsWith('/admin')) return;

    const storedUser = getStoredUser();
    if (storedUser) {
      setUser(storedUser);
      if (needsReVerification(storedUser)) {
        setMode('re-verify');
        setEmail(storedUser.email);
        setName(storedUser.name);
        const t = setTimeout(() => setShow(true), 25000);
        return () => clearTimeout(t);
      } else {
        setMode('welcome');
        setShow(true);
        const t = setTimeout(() => setShow(false), 3000);
        return () => clearTimeout(t);
      }
    } else {
      const dismissed = localStorage.getItem('gcf_lead_dismissed');
      const threeDays = 3 * 24 * 60 * 60 * 1000;
      if (dismissed && Date.now() - parseInt(dismissed, 10) < threeDays) return;

      const t = setTimeout(() => setShow(true), 25000);
      return () => clearTimeout(t);
    }
  }, [router.pathname]);

  // Global triggers
  useEffect(() => {
    const handleTrigger = () => {
      setStep('details');
      setMode('new');
      setShow(true);
    };
    window.addEventListener('gcf-show-modal', handleTrigger);
    return () => window.removeEventListener('gcf-show-modal', handleTrigger);
  }, []);

  // OTP Timer logic
  useEffect(() => {
    if (step !== 'otp' || timer <= 0) {
      if (timer === 0) setResendDisabled(false);
      return;
    }
    const iv = setInterval(() => setTimer(t => t - 1), 1000);
    return () => clearInterval(iv);
  }, [step, timer]);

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
        setResendDisabled(true);
        setTimeout(() => otpRefs.current[0]?.focus(), 100);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to send code');
      }
    } catch (err) {
      setError('Network error. Try again.');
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
      const data = await res.json();
      if (res.ok) {
        const updatedUser = storeUser(data.user || { email, name });
        setUser(updatedUser);
        if (mode === 'new') {
          setStep('onboarding');
          setTimeout(() => setShow(false), 5000);
        } else {
          setShow(false);
        }
      } else {
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        if (newAttempts >= 3) {
          setError('Too many attempts');
        } else {
          setError('Wrong OTP. Try again.');
        }
        setOtp(['', '', '', '', '', '']);
        otpRefs.current[0]?.focus();
      }
    } catch (err) {
      setError('Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const onOtpChange = (idx, val) => {
    if (attempts >= 3) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  if (!show && step !== 'onboarding') return null;

  // ── Welcome Back Pill ──────────────────────────────────────────────────────
  if (mode === 'welcome' && show) {
    return (
      <div 
        style={{
          position: 'fixed', top: '24px', right: '24px', backgroundColor: C.gold, color: C.bg,
          padding: '12px 24px', borderRadius: '40px', fontWeight: 700, fontSize: '15px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)', zIndex: 10000, cursor: 'pointer',
          animation: 'gcfFadeInOut 3s forwards', display: 'flex', alignItems: 'center', gap: '8px'
        }}
        onClick={() => window.dispatchEvent(new CustomEvent('open-sidebar'))}
      >
        Welcome back, {user?.name?.split(' ')[0]} 👋
        <style>{`
          @keyframes gcfFadeInOut {
            0% { opacity: 0; transform: translateY(-20px); }
            10% { opacity: 1; transform: translateY(0); }
            90% { opacity: 1; transform: translateY(0); }
            100% { opacity: 0; transform: translateY(-20px); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div style={overlay}>
      <style>{`
        @keyframes gcfSlideUp {
          from { opacity: 0; transform: translateY(60px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .gcf-input:focus { border-color: ${C.gold} !important; }
        @media (max-width: 640px) {
          #gcf-modal { max-width: 100% !important; border-radius: 24px 24px 0 0 !important; }
        }
      `}</style>

      <div id="gcf-modal" style={modalContainer}>
        <button style={closeBtn} onClick={() => setShow(false)}>×</button>

        {/* DETAILS STEP */}
        {step === 'details' && (
          <div>
            <h2 style={title}>{mode === 're-verify' ? `Welcome back, ${name.split(' ')[0]}` : 'Track GIFT City Funds'}</h2>
            <p style={subtitle}>
              {mode === 're-verify' 
                ? 'Quick verify to access your watchlist.' 
                : 'Save funds, get NAV alerts, and stay ahead of the market.'}
            </p>

            {error && <div style={{ color: C.red, fontSize: '14px', marginBottom: '16px', fontWeight: 500 }}>{error}</div>}

            <form onSubmit={handleSendOTP}>
              {mode === 'new' && (
                <div style={{ marginBottom: '12px' }}>
                  <input 
                    style={inputBase} className="gcf-input"
                    placeholder="Your Name" 
                    value={name} onChange={e => setName(e.target.value)} required
                  />
                </div>
              )}
              <div style={{ marginBottom: '20px' }}>
                <input 
                  style={mode === 're-verify' ? { ...inputBase, opacity: 0.7 } : inputBase} 
                  className="gcf-input"
                  placeholder="Email Address" 
                  type="email" value={email} onChange={e => setEmail(e.target.value)} 
                  required disabled={mode === 're-verify'}
                />
              </div>

              <button type="submit" style={primaryBtn} disabled={loading}>
                {loading ? 'Sending Code...' : 'Get OTP →'}
              </button>
            </form>
          </div>
        )}

        {/* OTP STEP */}
        {step === 'otp' && (
          <div>
            <h2 style={title}>Verify Email</h2>
            <p style={subtitle}>We sent a 6-digit code to <span style={{ color: C.text }}>{email}</span></p>

            {error && <div style={{ color: C.red, fontSize: '14px', marginBottom: '16px', fontWeight: 500 }}>{error}</div>}

            <div style={otpGrid}>
              {otp.map((d, idx) => (
                <input
                  key={idx}
                  ref={el => otpRefs.current[idx] = el}
                  style={otpBox}
                  value={d}
                  onChange={e => onOtpChange(idx, e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Backspace' && !otp[idx] && idx > 0) otpRefs.current[idx-1].focus();
                  }}
                  maxLength={1}
                  disabled={attempts >= 3}
                />
              ))}
            </div>

            <button 
              onClick={handleVerifyOTP} 
              style={primaryBtn} 
              disabled={loading || otp.some(d => !d) || attempts >= 3}
            >
              {loading ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px' }}>
              {timer > 0 ? (
                <span style={{ color: C.dim }}>Resend code in {timer}s</span>
              ) : (
                <button 
                  onClick={handleSendOTP} 
                  style={{ background: 'none', border: 'none', color: C.gold, fontWeight: 600, cursor: 'pointer' }}
                >
                  Resend OTP
                </button>
              )}
              <div style={{ marginTop: '12px' }}>
                <button 
                  onClick={() => setStep('details')}
                  style={{ background: 'none', border: 'none', color: C.muted, fontSize: '13px', cursor: 'pointer' }}
                >
                  ← Use different email
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ONBOARDING STEP */}
        {step === 'onboarding' && (
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ 
              width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'rgba(34, 197, 94, 0.1)',
              display: 'flex', alignItems: 'center', justifyCenter: 'center', margin: '0 auto 24px',
              border: `2px solid ${C.green}`
            }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={C.green} strokeWidth="3" style={{ margin: 'auto' }}>
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 style={title}>You're all set, {user?.name?.split(' ')[0]}!</h2>
            <p style={subtitle}>Tap ♡ on any fund to track it in your watchlist.</p>
            
            <div style={{ 
              position: 'relative', height: '60px', margin: '20px 0',
              animation: 'gcfBounce 2s infinite'
            }}>
              <p style={{ color: C.gold, fontWeight: 600, fontSize: '14px' }}>Watchlist cards are here</p>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2" style={{ transform: 'rotate(90deg)', marginTop: '8px' }}>
                <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
              </svg>
            </div>

            <a 
              href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
              target="_blank" rel="noopener noreferrer"
              style={{ ...primaryBtn, textDecoration: 'none', marginTop: '24px' }}
            >
              Book Free Consultation
            </a>

            <style>{`
              @keyframes gcfBounce {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(10px); }
              }
            `}</style>
          </div>
        )}
      </div>
    </div>
  );
}
