// components/Header.js
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { getStoredUser } from '../lib/userIdentity';

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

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

        <div className="flex items-center gap-6">
          {user ? (
            <button 
              onClick={openSidebar}
              className="relative p-0.5 rounded-full border-2 transition-all hover:scale-105"
              style={{ borderColor: '#1A2D4A' }}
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
              className="text-sm font-medium transition-colors"
              style={{ color: '#8A9BBB' }}
            >
              Sign In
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
        </div>
      </div>
      
      <style>{`
        .text-gold { color: #C5A059; }
        .text-muted { color: #8A9BBB; }
        .border-navy { border-color: #060E1F; }
      `}</style>
    </header>
  );
}