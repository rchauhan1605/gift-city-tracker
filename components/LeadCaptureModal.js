import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';

const colors = {
  bg: '#060E1F',
  card: '#0F1E35',
  border: '#1A2D4A',
  text: '#F0EDE6',
  muted: '#8A9BBB',
  gold: '#C5A059',
  navy: '#060E1F',
};

const S = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: '20px',
    backdropFilter: 'blur(4px)',
  },
  modal: {
    backgroundColor: colors.card,
    border: `1px solid ${colors.border}`,
    borderRadius: '12px',
    width: '100%',
    maxWidth: '440px',
    position: 'relative',
    padding: '40px 32px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
    animation: 'modalSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
  },
  closeBtn: {
    position: 'absolute',
    top: '16px',
    right: '16px',
    background: 'none',
    border: 'none',
    color: colors.muted,
    fontSize: '24px',
    cursor: 'pointer',
    padding: '4px',
    lineHeight: 1,
  },
  title: {
    fontFamily: 'Cormorant Garamond, serif',
    color: colors.gold,
    fontSize: '32px',
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: '12px',
    lineHeight: '1.2',
  },
  subtitle: {
    fontFamily: 'DM Sans, sans-serif',
    color: colors.muted,
    fontSize: '16px',
    textAlign: 'center',
    marginBottom: '32px',
    lineHeight: '1.5',
  },
  label: {
    display: 'block',
    color: colors.muted,
    fontSize: '12px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '8px',
  },
  input: {
    width: '100%',
    padding: '16px',
    backgroundColor: colors.bg,
    border: `1px solid ${colors.border}`,
    borderRadius: '8px',
    color: colors.text,
    fontSize: '18px',
    outline: 'none',
    marginBottom: '20px',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
  },
  checkboxContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '24px',
    cursor: 'pointer',
  },
  checkbox: {
    width: '18px',
    height: '18px',
    cursor: 'pointer',
    accentColor: colors.gold,
  },
  button: {
    width: '100%',
    height: '56px',
    backgroundColor: colors.gold,
    color: colors.navy,
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.1s, opacity 0.2s',
  },
  footerText: {
    textAlign: 'center',
    fontSize: '12px',
    color: '#52617A',
    marginTop: '20px',
  },
  otpContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(6, 1fr)',
    gap: '8px',
    marginBottom: '24px',
  },
  otpInput: {
    width: '100%',
    height: '56px',
    backgroundColor: colors.bg,
    border: `1px solid ${colors.border}`,
    borderRadius: '8px',
    color: colors.gold,
    fontSize: '24px',
    fontWeight: '700',
    textAlign: 'center',
    outline: 'none',
  },
  resendText: {
    textAlign: 'center',
    fontSize: '14px',
    color: colors.muted,
    marginTop: '20px',
  },
  resendLink: {
    color: colors.gold,
    textDecoration: 'none',
    fontWeight: '600',
    cursor: 'pointer',
    marginLeft: '4px',
  },
  backLink: {
    display: 'block',
    textAlign: 'center',
    fontSize: '14px',
    color: colors.muted,
    marginTop: '16px',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
  thankYouIcon: {
    width: '64px',
    height: '64px',
    backgroundColor: 'rgba(197, 160, 89, 0.1)',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 24px',
    color: colors.gold,
    fontSize: '32px',
  }
};

export default function LeadCaptureModal() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [step, setStep] = useState('phone'); // phone, otp, thanks
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [showEmail, setShowEmail] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(30);
  const otpRefs = useRef([]);

  // Timing Logic
  useEffect(() => {
    console.log('LeadCaptureModal useEffect running. Path:', router.pathname);
    if (router.pathname.startsWith('/admin')) {
      console.log('Excluding modal from admin');
      return;
    }

    const captured = localStorage.getItem('gcf_lead_captured');
    const dismissed = localStorage.getItem('gcf_lead_dismissed');
    const dismissedAt = parseInt(dismissed || '0');
    const sevenDays = 7 * 24 * 60 * 60 * 1000;

    console.log('Status:', { captured, dismissed, diff: Date.now() - dismissedAt });

    if (captured) return;
    if (dismissed && Date.now() - dismissedAt < sevenDays) return;

    console.log('Setting timeout for 2s');
    const timeout = setTimeout(() => {
      console.log('Showing modal now');
      setShow(true);
    }, 2000);

    return () => clearTimeout(timeout);
  }, [router.pathname]);

  // OTP Countdown
  useEffect(() => {
    let interval;
    if (step === 'otp' && timer > 0) {
      interval = setInterval(() => {
        setTimer((t) => t - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const handleDismiss = () => {
    localStorage.setItem('gcf_lead_dismissed', Date.now().toString());
    setShow(false);
  };

  const validatePhone = (val) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError('');

    if (phone.length !== 10) {
      setError('Please enter a 10-digit mobile number');
      return;
    }
    if (!/^[6-9]/.test(phone)) {
      setError('Please enter a valid Indian mobile number');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/leads/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, email: showEmail ? email : null }),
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
      } else {
        setError(data.error || 'Failed to send OTP');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    // Auto-advance
    if (value && index < 5) {
      otpRefs.current[index + 1].focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1].focus();
    }
  };

  const handleVerifyOTP = async (e) => {
    if (e) e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length < 6) return;

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/leads/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp: fullOtp }),
      });
      const data = await res.json();

      if (res.ok) {
        setStep('thanks');
        localStorage.setItem('gcf_lead_captured', 'true');
        setTimeout(() => setShow(false), 5000);
      } else {
        setError(data.error || 'Invalid OTP');
        // Clear OTP on error if needed
        if (data.error?.includes('attempts')) {
            // Wait for user to retry later
        }
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Auto-submit OTP
  useEffect(() => {
    if (otp.join('').length === 6) {
      handleVerifyOTP();
    }
  }, [otp]);

  console.log('LeadCaptureModal render. Show:', show, 'Step:', step);
  if (!show) return null;

  return (
    <div style={S.overlay} onClick={(e) => e.target === e.currentTarget && handleDismiss()}>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes modalSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}} />
      
      <div style={S.modal}>
        <button style={S.closeBtn} onClick={handleDismiss}>&times;</button>

        {step === 'phone' && (
          <form onSubmit={handleSendOTP}>
            <h2 style={S.title}>Stay Updated on GIFT City Funds</h2>
            <p style={S.subtitle}>Get NAV updates and expert insights directly on WhatsApp. Free.</p>
            
            {error && <p style={{ color: '#EF4444', fontSize: '14px', textAlign: 'center', marginBottom: '16px' }}>{error}</p>}

            <label style={S.label}>Your Mobile Number</label>
            <input
              type="tel"
              placeholder="10-digit mobile number"
              value={phone}
              onChange={(e) => validatePhone(e.target.value)}
              style={S.input}
              maxLength={10}
              autoFocus
            />

            <div style={S.checkboxContainer} onClick={() => setShowEmail(!showEmail)}>
              <input 
                type="checkbox" 
                checked={showEmail} 
                onChange={() => {}} 
                style={S.checkbox} 
              />
              <span style={{ fontSize: '14px', color: colors.text }}>Also send me new fund alerts via email</span>
            </div>

            {showEmail && (
              <>
                <label style={S.label}>Your Email Address</label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={S.input}
                />
              </>
            )}

            <button type="submit" disabled={loading} style={{ ...S.button, opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Sending...' : 'Send OTP →'}
            </button>
            
            <p style={S.footerText}>We respect your privacy. No spam. Unsubscribe anytime.</p>
          </form>
        )}

        {step === 'otp' && (
          <div>
            <h2 style={S.title}>Enter OTP</h2>
            <p style={S.subtitle}>We sent a 6-digit code to +91 XXXXXX{phone.slice(-4)}</p>

            {error && <p style={{ color: '#EF4444', fontSize: '14px', textAlign: 'center', marginBottom: '16px' }}>{error}</p>}

            <div style={S.otpContainer}>
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (otpRefs.current[idx] = el)}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                  style={S.otpInput}
                  inputMode="numeric"
                  autoFocus={idx === 0}
                />
              ))}
            </div>

            <button onClick={handleVerifyOTP} disabled={loading || otp.join('').length < 6} style={{ ...S.button, opacity: (loading || otp.join('').length < 6) ? 0.7 : 1 }}>
              {loading ? 'Verifying...' : 'Verify & Continue →'}
            </button>

            <div style={S.resendText}>
              {timer > 0 ? (
                `Resend in 0:${timer.toString().padStart(2, '0')}`
              ) : (
                <>Didn't get it? <span style={S.resendLink} onClick={handleSendOTP}>Resend OTP</span></>
              )}
            </div>

            <span style={S.backLink} onClick={() => setStep('phone')}>Go back</span>
          </div>
        )}

        {step === 'thanks' && (
          <div style={{ textAlign: 'center' }}>
            <div style={S.thankYouIcon}>✓</div>
            <h2 style={S.title}>You're all set!</h2>
            <p style={S.subtitle}>We'll notify you when NAVs update and when new GIFT City funds launch. Want to speak with an advisor now?</p>

            <button 
              onClick={() => window.location.href = 'https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment'} 
              style={{ ...S.button, marginBottom: '12px' }}
            >
              Book Free Consultation →
            </button>
            <button onClick={() => setShow(false)} style={{ ...S.button, backgroundColor: 'transparent', color: colors.muted, border: `1px solid ${colors.border}` }}>
              Maybe Later
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
