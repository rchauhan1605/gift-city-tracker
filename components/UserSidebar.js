// components/UserSidebar.js
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getStoredUser, clearUser } from '../lib/userIdentity';

const C = {
  bg:     '#060E1F',
  card:   '#0F1E35',
  border: '#1A2D4A',
  text:   '#F0EDE6',
  muted:  '#8A9BBB',
  dim:    '#52617A',
  gold:   '#C5A059',
  red:    '#EF4444',
};

export default function UserSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [user, setUser] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Detect mobile for bottom-sheet vs right-drawer
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true);
    };
    window.addEventListener('open-sidebar', handleOpen);
    return () => window.removeEventListener('open-sidebar', handleOpen);
  }, []);

  useEffect(() => {
    if (isOpen) refreshData();
  }, [isOpen]);

  const refreshData = async () => {
    const storedUser = getStoredUser();
    setUser(storedUser);
    if (!storedUser) return;

    setLoading(true);
    try {
      // 1. Fetch Wishlist
      const wRes = await fetch(`/api/wishlist/get?email=${storedUser.email}`);
      const wData = await wRes.json();
      if (wRes.ok) setWishlist(wData.wishlist || []);

      // 2. Fetch Notifications
      const nRes = await fetch(`/api/notifications/get?email=${storedUser.email}`);
      const nData = await nRes.json();
      if (nRes.ok) {
        setNotifications(nData.notifications || []);
        setUnreadCount(nData.unread || 0);
      }
    } catch (err) {
      console.error('Sidebar refresh error:', err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notifId) => {
    if (!user) return;
    try {
      const res = await fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, notification_id: notifId })
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => n.id === notifId ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Mark read error:', err);
    }
  };

  const toggleWishlist = async (fundId, fundName) => {
    if (!user) return;
    try {
      const res = await fetch('/api/wishlist/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, fund_id: fundId, fund_name: fundName })
      });
      if (res.ok) refreshData();
    } catch (err) {
      console.error('Toggle wishlist error:', err);
    }
  };

  const logout = () => {
    clearUser();
    setIsOpen(false);
    window.location.reload();
  };

  const timeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  };

  if (!isOpen) return null;

  // Mobile: bottom-sheet | Desktop: right-drawer
  const panelStyle = isMobile
    ? {
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '88vh',
        borderRadius: '20px 20px 0 0',
        backgroundColor: C.card,
        borderTop: `1px solid ${C.border}`,
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.5)',
        animation: 'slideUpSheet 0.35s cubic-bezier(0.16, 1, 0.3, 1) both',
        zIndex: 10001,
      }
    : {
        width: '100%',
        maxWidth: '440px',
        height: '100%',
        backgroundColor: C.card,
        borderLeft: `1px solid ${C.border}`,
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
      };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: 'rgba(0,0,0,0.5)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        justifyContent: isMobile ? 'flex-end' : 'flex-end',
        alignItems: isMobile ? 'flex-end' : 'stretch',
      }}
      onClick={(e) => e.target === e.currentTarget && setIsOpen(false)}
    >
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
        @keyframes slideUpSheet {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
      `}</style>

      <div
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: C.border }}>
          <div>
            <h2 className="text-xl font-bold" style={{ color: C.text }}>{user?.name?.split(' ')[0]}'s Portfolio</h2>
            <p className="text-xs" style={{ color: C.dim }}>Investor Dashboard</p>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-2 rounded-lg hover:bg-navy transition-colors"
            style={{ color: C.muted }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Watchlist Dashboard Link */}
          <div>
            <Link 
              href="/watchlist"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-between p-4 rounded-xl border font-bold text-sm transition-all hover:scale-[1.01]"
              style={{ background: 'linear-gradient(135deg, #1A2D4A 0%, #0F1E35 100%)', borderColor: C.gold, color: C.text }}
            >
              <div className="flex items-center gap-3">
                <span style={{ fontSize: '18px' }}>📊</span>
                <div>
                  <span className="block font-bold">Watchlist Dashboard</span>
                  <span className="block text-[11px] font-normal" style={{ color: C.muted }}>Interactive charts &amp; 4x daily reports</span>
                </div>
              </div>
              <span style={{ color: C.gold, fontSize: '16px' }}>→</span>
            </Link>
          </div>

          {/* Wishlist Section */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: C.gold }}>My Watchlist</h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-navy text-muted border border-border">{wishlist.length} Funds</span>
            </div>
            {wishlist.length === 0 ? (
              <div className="py-10 text-center rounded-2xl border border-dashed" style={{ borderColor: C.border }}>
                <p style={{ color: C.muted, fontSize: '14px' }}>No funds saved yet.</p>
                <p style={{ color: C.dim, fontSize: '12px', marginTop: '4px' }}>Tap ♡ on any fund to track it.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {wishlist.map(item => (
                  <div key={item.id} className="p-4 rounded-xl border flex items-center justify-between group transition-all hover:border-gold/30" style={{ borderColor: C.border, background: C.bg }}>
                    <div>
                      <Link href={`/fund/${item.fund_id}`}>
                        <span className="font-semibold hover:text-gold transition-colors block" style={{ color: C.text, fontSize: '15px' }}>{item.fund_name}</span>
                      </Link>
                      <div className="flex items-center gap-2 mt-1">
                        <span style={{ color: C.dim, fontSize: '12px' }}>
                          Current: <span style={{ color: C.text }}>${item.fund_details?.nav?.toFixed(2) || '—'}</span>
                        </span>
                        {item.fund_details?.nav > item.last_nav_seen && (
                          <span className="text-green-400 text-[10px] font-bold">▲</span>
                        )}
                      </div>
                    </div>
                    <button 
                      onClick={() => toggleWishlist(item.fund_id, item.fund_name)}
                      className="p-2 text-dim hover:text-red transition-all"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Notifications Section */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: C.gold }}>Recent Updates</h3>
              {unreadCount > 0 && <span className="w-2 h-2 rounded-full bg-red animate-pulse"></span>}
            </div>
            {notifications.length === 0 ? (
              <p style={{ color: C.dim, fontSize: '13px' }}>No updates yet. We'll notify you when your saved funds have news.</p>
            ) : (
              <div className="space-y-4">
                {notifications.map(n => (
                  <div 
                    key={n.id} 
                    className="flex gap-4 cursor-pointer group"
                    onClick={() => !n.is_read && markAsRead(n.id)}
                  >
                    <div className="shrink-0 mt-1.5">
                      {!n.is_read ? (
                        <div className="w-2 h-2 rounded-full bg-gold"></div>
                      ) : (
                        <div className="w-2 h-2 rounded-full border border-dim"></div>
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-[14px] font-bold leading-tight group-hover:text-gold transition-colors" style={{ color: C.text }}>{n.title}</h4>
                      <p className="text-[13px] mt-1 leading-relaxed" style={{ color: C.muted }}>{n.message}</p>
                      <span className="text-[11px] mt-2 block" style={{ color: C.dim }}>{timeAgo(n.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Consultation CTA */}
          <div className="p-6 rounded-2xl text-center" style={{ background: 'linear-gradient(135deg, #1A2D4A 0%, #0F1E35 100%)', border: `1px solid ${C.border}` }}>
            <p className="font-bold mb-3" style={{ color: C.text }}>Want advice on your watchlist?</p>
            <a 
              href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
              target="_blank" rel="noopener noreferrer"
              className="inline-block w-full py-3 rounded-xl font-bold transition-transform hover:scale-[1.02]"
              style={{ backgroundColor: C.gold, color: C.bg }}
            >
              Book Free Call →
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t" style={{ borderColor: C.border }}>
          <button 
            onClick={logout}
            className="w-full py-3 rounded-xl border font-medium hover:bg-red/10 hover:text-red hover:border-red transition-all"
            style={{ borderColor: C.border, color: C.muted }}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
