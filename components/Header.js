// components/Header.js
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { getStoredUser } from '../lib/userIdentity';

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const checkUser = async () => {
      const storedUser = getStoredUser();
      setUser(storedUser);
      
      if (storedUser) {
        try {
          const res = await fetch(`/api/notifications/get?email=${storedUser.email}`);
          const data = await res.json();
          if (res.ok) setUnreadCount(data.unread || 0);
        } catch (err) {
          console.error('Failed to fetch unread count:', err);
        }
      }
    };
    checkUser();
    
    // Listen for storage changes or custom login events if any
    window.addEventListener('storage', checkUser);
    window.addEventListener('gcf-user-updated', checkUser);
    return () => {
      window.removeEventListener('storage', checkUser);
      window.removeEventListener('gcf-user-updated', checkUser);
    };
  }, []);

  const openSidebar = () => {
    window.dispatchEvent(new CustomEvent('open-sidebar'));
  };

  const showLogin = () => {
    window.dispatchEvent(new CustomEvent('gcf-show-modal'));
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-[100] border-b" style={{ background: '#060E1F', borderColor: '#1A2D4A' }}>
      <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xl transition-transform group-hover:scale-105" style={{ background: 'linear-gradient(135deg, #C5A059 0%, #9A7B3E 100%)', color: '#060E1F' }}>
            G
          </div>
          <span className="font-bold text-xl tracking-tight hidden sm:block" style={{ color: '#F0EDE6' }}>
            GIFT City Tracker
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          <Link href="/" className={`text-sm font-medium transition-colors ${router.pathname === '/' ? 'text-gold' : 'text-muted hover:text-white'}`}>
            Explore Funds
          </Link>
          <Link href="/compare" className={`text-sm font-medium transition-colors ${router.pathname === '/compare' ? 'text-gold' : 'text-muted hover:text-white'}`}>
            Compare
          </Link>
          <Link href="/watchlist" className={`text-sm font-medium transition-colors ${router.pathname === '/watchlist' ? 'text-gold' : 'text-muted hover:text-white'}`}>
            Watchlist
          </Link>
        </nav>

        <div className="flex items-center gap-3 sm:gap-6">
          {user ? (
            <button 
              onClick={openSidebar}
              className="relative p-0.5 rounded-full border-2 transition-all hover:scale-105"
              style={{ borderColor: '#1A2D4A' }}
              aria-label="Open portfolio sidebar"
            >
              <div 
                className="w-9 h-9 rounded-full flex items-center justify-center font-bold"
                style={{ backgroundColor: '#C5A059', color: '#060E1F', fontSize: '14px' }}
              >
                {user.name?.charAt(0).toUpperCase()}
              </div>
              {unreadCount > 0 && (
                <div 
                  className="absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-navy"
                  style={{ backgroundColor: '#EF4444' }}
                ></div>
              )}
            </button>
          ) : (
            <button 
              onClick={showLogin}
              className="text-sm font-medium transition-colors py-2 px-3.5 focus:outline-none focus:ring-2 focus:ring-gold rounded-lg border"
              style={{ color: '#8A9BBB', borderColor: '#1A2D4A', background: 'rgba(26,45,74,0.2)' }}
            >
              Investor Portal
            </button>
          )}

          <a
            href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:block px-6 py-2.5 rounded-lg font-bold text-sm transition-all hover:scale-105 shadow-lg shadow-gold/10"
            style={{ backgroundColor: '#C5A059', color: '#060E1F' }}
          >
            Consult Expert
          </a>

          {/* Mobile Burger Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden flex items-center justify-center p-2 rounded-lg text-muted hover:text-white transition-all focus:outline-none focus:ring-2 focus:ring-gold"
            style={{ minWidth: '48px', minHeight: '48px', color: '#8A9BBB' }}
            aria-label={mobileMenuOpen ? "Close mobile menu" : "Open mobile menu"}
            aria-expanded={mobileMenuOpen}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              {mobileMenuOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <>
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile sliding drawer overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 z-[99] md:hidden flex justify-end"
          onClick={() => setMobileMenuOpen(false)}
          style={{ backgroundColor: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)', top: '80px' }}
        >
          <div 
            className="w-full max-w-[280px] h-[calc(100vh-80px)] flex flex-col justify-between p-6 shadow-2xl animate-slide-in"
            style={{ backgroundColor: '#0F1E35', borderLeft: '1px solid #1A2D4A' }}
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="flex flex-col gap-6 mt-4">
              <Link 
                href="/" 
                onClick={() => setMobileMenuOpen(false)}
                className={`text-base font-bold transition-colors pb-3 border-b border-navy-500 ${router.pathname === '/' ? 'text-gold' : 'text-muted hover:text-white'}`}
              >
                Explore Funds
              </Link>
              <Link 
                href="/compare" 
                onClick={() => setMobileMenuOpen(false)}
                className={`text-base font-bold transition-colors pb-3 border-b border-navy-500 ${router.pathname === '/compare' ? 'text-gold' : 'text-muted hover:text-white'}`}
              >
                Compare Funds
              </Link>
              <Link 
                href="/watchlist" 
                onClick={() => setMobileMenuOpen(false)}
                className={`text-base font-bold transition-colors pb-3 border-b border-navy-500 ${router.pathname === '/watchlist' ? 'text-gold' : 'text-muted hover:text-white'}`}
              >
                My Watchlist
              </Link>
            </nav>

            <div className="pb-8">
              <a
                href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center w-full py-3.5 rounded-xl font-bold text-sm transition-all hover:scale-[1.02] shadow-lg shadow-gold/10"
                style={{ backgroundColor: '#C5A059', color: '#060E1F' }}
                onClick={() => setMobileMenuOpen(false)}
              >
                Consult Expert →
              </a>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        .text-gold { color: #C5A059; }
        .text-muted { color: #8A9BBB; }
        .border-navy { border-color: #060E1F; }
        .border-navy-500 { border-color: #1E3358; }
        @keyframes slideInMobile {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .animate-slide-in {
          animation: slideInMobile 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>
    </header>
  );
}