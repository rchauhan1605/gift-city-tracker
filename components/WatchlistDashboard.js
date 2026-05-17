// components/WatchlistDashboard.js
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getStoredUser } from '../lib/userIdentity';

const C = {
  bg:      '#060E1F',
  card:    '#0F1E35',
  border:  '#1A2D4A',
  text:    '#F0EDE6',
  muted:   '#8A9BBB',
  dim:     '#52617A',
  gold:    '#C5A059',
  green:   '#4ADE80',
  red:     '#F87171',
  blue:    '#3B82F6',
};

export default function WatchlistDashboard() {
  const [user, setUser] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [news, setNews] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedUpdate, setExpandedUpdate] = useState(null);
  const [activeTab, setActiveTab] = useState('portfolio'); // 'portfolio' | 'updates' | 'news' | 'insights'

  useEffect(() => {
    const storedUser = getStoredUser();
    setUser(storedUser);
    if (!storedUser) {
      setLoading(false);
      return;
    }
    fetchData(storedUser.email);
  }, []);

  const fetchData = async (email) => {
    setLoading(true);
    try {
      const viewed = localStorage.getItem('gct_viewed_funds') || '';

      // Execute all independent API fetches concurrently to eliminate the sequential waterfall
      const [wRes, nRes, newsRes, iRes] = await Promise.all([
        fetch(`/api/wishlist/get?email=${email}`),
        fetch(`/api/notifications/get?email=${email}`),
        fetch(`/api/notifications/news-feed?email=${email}`),
        fetch(`/api/insights/get?email=${email}&viewed=${viewed}`)
      ]);

      // 1. Process Watchlist
      if (wRes.ok) {
        const wData = await wRes.json();
        setWishlist(wData.wishlist || []);
      }

      // 2. Process Notifications (Daily Updates)
      if (nRes.ok) {
        const nData = await nRes.json();
        const watchlistUpdates = (nData.notifications || []).filter(n => n.type === 'watchlist_update');
        setNotifications(watchlistUpdates);
        if (watchlistUpdates.length > 0) {
          setExpandedUpdate(watchlistUpdates[0].id); // expand latest by default
        }
      }

      // 3. Process Live News Feed
      if (newsRes.ok) {
        const newsData = await newsRes.json();
        setNews(newsData.articles || []);
      }

      // 4. Process AI Insights
      if (iRes.ok) {
        const iData = await iRes.json();
        if (iData.insights) setInsights(iData.insights);
      }

    } catch (err) {
      console.error('Watchlist dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const markAllRead = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, notification_id: 'all' })
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      }
    } catch (err) {
      console.error('Mark all read error:', err);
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
      if (res.ok) {
        const data = await res.json();
        if (!data.saved) {
          setWishlist(prev => prev.filter(item => item.fund_id !== fundId));
        }
      }
    } catch (err) {
      console.error('Toggle wishlist error:', err);
    }
  };

  // Safe client-side local storage cleanup triggers trigger modal
  const openIdentityModal = () => {
    window.dispatchEvent(new Event('open-identity-modal'));
  };

  // Renders a high-fidelity SVG sparkline of the NAV trend
  const renderSparkline = (trend) => {
    if (!trend || trend.length < 2) {
      return (
        <svg width="140" height="40" style={{ opacity: 0.25 }}>
          <line x1="8" y1="20" x2="132" y2="20" stroke={C.dim} strokeWidth="1.5" strokeDasharray="4 3" strokeLinecap="round" />
        </svg>
      );
    }
    const width = 140;
    const height = 40;
    const min = Math.min(...trend);
    const max = Math.max(...trend);
    const range = max - min || 1;
    
    const points = trend.map((val, index) => {
      const x = (index / (trend.length - 1)) * width;
      const y = height - 4 - ((val - min) / range) * (height - 8); // pad points
      return `${x},${y}`;
    }).join(' ');

    const isUp = trend[trend.length - 1] >= trend[0];
    const strokeColor = isUp ? C.green : C.red;

    return (
      <svg width={width} height={height} className="overflow-visible">
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    );
  };

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 text-center bg-[#060E1F]">
        <div className="max-w-md p-8 rounded-2xl border bg-[#0F1E35] border-[#1A2D4A] shadow-2xl">
          <div className="w-16 h-16 bg-[#C5A059]/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-3 text-[#F0EDE6]">Access Your Watchlist</h2>
          <p className="text-[#8A9BBB] mb-6 text-sm leading-relaxed">
            Register or log in to track outbound funds, view custom NAV sparklines, and receive 4x daily market reports.
          </p>
          <button
            onClick={openIdentityModal}
            className="w-full py-3.5 rounded-xl font-bold transition-all hover:scale-[1.02] shadow-lg shadow-gold/10"
            style={{ backgroundColor: C.gold, color: C.bg }}
          >
            Access Dashboard Now
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-[#060E1F] min-h-screen py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-10 animate-pulse">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-6 border-b border-[#1A2D4A]">
            <div>
              <div className="h-4 w-28 rounded-md bg-[#1A2D4A] mb-3"></div>
              <div className="h-9 w-56 rounded-md bg-[#1A2D4A] mb-2"></div>
              <div className="h-4 w-80 rounded-md bg-[#1A2D4A]"></div>
            </div>
            <div className="h-11 w-48 rounded-xl bg-[#1A2D4A]"></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="p-6 rounded-2xl border border-[#1A2D4A] bg-[#0F1E35]">
                <div className="h-3 w-24 rounded bg-[#1A2D4A] mb-4"></div>
                <div className="h-8 w-16 rounded bg-[#1A2D4A]"></div>
              </div>
            ))}
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="p-6 rounded-2xl border border-[#1A2D4A] bg-[#0F1E35]">
                <div className="h-5 w-48 rounded bg-[#1A2D4A] mb-3"></div>
                <div className="h-4 w-full rounded bg-[#1A2D4A] mb-2"></div>
                <div className="h-4 w-3/4 rounded bg-[#1A2D4A]"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Portfolio average returns calculation
  const validReturns = wishlist
    .map(item => item.fund_details?.return_1y)
    .filter(r => r !== null && r !== undefined);
  const avgReturn = validReturns.length > 0 
    ? (validReturns.reduce((a, b) => a + b, 0) / validReturns.length).toFixed(2)
    : '—';

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="bg-[#060E1F] min-h-screen text-[#F0EDE6] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-6 border-b border-[#1A2D4A]">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded bg-[#C5A059]/10" style={{ color: C.gold }}>
                HNI Premium Suite
              </span>
              {unreadCount > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EF4444] text-[#F0EDE6] animate-pulse">
                  {unreadCount} New Update{unreadCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight mt-2 sm:text-4xl">
              Welcome back, {user.name || 'there'}
            </h1>
            <p className="mt-1 text-sm" style={{ color: C.muted }}>
              Your private intelligence layer for GIFT City outbound investing.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button 
              onClick={() => fetchData(user.email)}
              className="px-3 py-2 rounded-lg text-xs transition-all flex items-center gap-1.5"
              style={{ color: C.dim, border: `1px solid ${C.border}` }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38"/>
              </svg>
              Refresh
            </button>
            <a 
              href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
              target="_blank" rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl font-bold text-sm transition-all hover:scale-[1.02]"
              style={{ backgroundColor: C.gold, color: C.bg, boxShadow: `0 4px 24px rgba(197,160,89,0.25)` }}
            >
              Book a Free Consultation
            </a>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl border" style={{ background: C.card, borderColor: C.border }}>
            <span style={{ color: C.dim, fontSize: '12px', fontWeight: 'bold', uppercase: 'true', tracking: '1px' }}>TRACKED MUTUAL FUNDS</span>
            <div className="text-3xl font-extrabold mt-2 flex items-baseline gap-2">
              {wishlist.length}
              <span className="text-xs font-normal" style={{ color: C.muted }}>Saved Funds</span>
            </div>
          </div>
          
          <div className="p-6 rounded-2xl border" style={{ background: C.card, borderColor: C.border }}>
            <span style={{ color: C.dim, fontSize: '12px', fontWeight: 'bold', uppercase: 'true', tracking: '1px' }}>AVERAGE 1-YEAR RETURN</span>
            <div className="text-3xl font-extrabold mt-2 flex items-baseline gap-2" style={{ color: avgReturn !== '—' ? C.green : C.text }}>
              {avgReturn !== '—' ? `${avgReturn}%` : '—'}
              <span className="text-xs font-normal" style={{ color: C.muted }}>Net Return</span>
            </div>
          </div>

          <div className="p-6 rounded-2xl border" style={{ background: C.card, borderColor: C.border }}>
            <span style={{ color: C.dim, fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.07em' }}>INTELLIGENCE UPDATES</span>
            <div className="text-3xl font-extrabold mt-2 flex items-baseline gap-2">
              {notifications.length > 0 ? notifications.length : '4×'}
              <span className="text-xs font-normal" style={{ color: C.muted }}>{notifications.length > 0 ? 'Reports Received' : 'Daily'}</span>
            </div>
            {notifications.length === 0 && (
              <span className="text-[11px]" style={{ color: C.dim }}>9AM · 2PM · 5PM · 9PM</span>
            )}
          </div>
        </div>

        {/* Tabs Control — horizontally scrollable on mobile */}
        <div className="flex border-b overflow-x-auto" style={{ borderColor: C.border, WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}>
          <button
            onClick={() => setActiveTab('portfolio')}
            className={`py-3.5 px-4 sm:px-6 font-bold text-sm border-b-2 transition-all whitespace-nowrap shrink-0 ${activeTab === 'portfolio' ? 'border-gold text-gold' : 'border-transparent hover:text-muted'}`}
            style={{ borderBottomColor: activeTab === 'portfolio' ? C.gold : 'transparent', color: activeTab === 'portfolio' ? C.gold : C.dim }}
          >
            Watchlist ({wishlist.length})
          </button>
          <button
            onClick={() => setActiveTab('updates')}
            className={`py-3.5 px-4 sm:px-6 font-bold text-sm border-b-2 transition-all relative whitespace-nowrap shrink-0 ${activeTab === 'updates' ? 'border-gold text-gold' : 'border-transparent hover:text-muted'}`}
            style={{ borderBottomColor: activeTab === 'updates' ? C.gold : 'transparent', color: activeTab === 'updates' ? C.gold : C.dim }}
          >
            Daily Reports
            {unreadCount > 0 && (
              <span className="absolute top-3 right-1.5 w-2 h-2 rounded-full bg-[#EF4444]"></span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('news')}
            className={`py-3.5 px-4 sm:px-6 font-bold text-sm border-b-2 transition-all whitespace-nowrap shrink-0 ${activeTab === 'news' ? 'border-gold text-gold' : 'border-transparent hover:text-muted'}`}
            style={{ borderBottomColor: activeTab === 'news' ? C.gold : 'transparent', color: activeTab === 'news' ? C.gold : C.dim }}
          >
            News Feed
          </button>
          <button
            onClick={() => setActiveTab('insights')}
            className={`py-3.5 px-4 sm:px-6 font-bold text-sm border-b-2 transition-all flex items-center gap-2 whitespace-nowrap shrink-0 ${activeTab === 'insights' ? 'border-gold text-gold' : 'border-transparent hover:text-muted'}`}
            style={{ borderBottomColor: activeTab === 'insights' ? C.gold : 'transparent', color: activeTab === 'insights' ? C.gold : C.dim }}
          >
            Intelligence
            <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm" style={{ color: C.green, border: `1px solid rgba(74,222,128,0.35)`, backgroundColor: 'rgba(74,222,128,0.08)' }}>LIVE</span>
          </button>
        </div>

        {/* Tab 1: Portfolio Watchlist */}
        {activeTab === 'portfolio' && (
          <div className="space-y-6">
            {wishlist.length === 0 ? (
              <div className="space-y-10 animate-fade-in">
                {/* Visual Onboarding State */}
                <div className="p-8 sm:p-12 text-center rounded-3xl border border-[#1A2D4A]" style={{ background: C.card }}>
                  <div className="max-w-2xl mx-auto space-y-6">
                    <span className="text-xs font-bold uppercase tracking-widest px-3 py-1 rounded bg-[#C5A059]/10" style={{ color: C.gold }}>
                      Intelligence Pipeline Inactive
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold" style={{ color: C.text }}>
                      Initialize Your Outbound Watchlist
                    </h2>
                    <p className="text-sm sm:text-base leading-relaxed" style={{ color: C.muted }}>
                      Shortlist and track global investment funds tax-efficiently. Once funds are added, your executive dashboard automatically aggregates valuation telemetry, returns analytics, and sentiment coverage.
                    </p>
                    <div className="pt-2">
                      <Link href="/" className="px-6 py-3.5 rounded-xl font-bold inline-flex items-center gap-2 hover:scale-[1.02] transition-transform" style={{ backgroundColor: C.gold, color: C.bg }}>
                        Browse & Bookmark Funds →
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Pipeline Steps Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    {
                      num: '01',
                      title: 'Outbound Selection',
                      desc: 'Bookmark fund cards to construct your personalized global tracking list.'
                    },
                    {
                      num: '02',
                      title: 'Telemetry Tracking',
                      desc: 'Automatic asset valuation, underlying currency changes, and global NAV drift computed daily.'
                    },
                    {
                      num: '03',
                      title: 'Private Reports',
                      desc: 'Receive executive-level summaries containing market momentum and geographical asset coverage.'
                    }
                  ].map(s => (
                    <div key={s.num} className="p-6 rounded-2xl border flex flex-col justify-between" style={{ background: C.card, borderColor: C.border }}>
                      <div>
                        <div className="text-sm font-bold font-mono tracking-widest mb-4" style={{ color: C.gold }}>{s.num} / PIPELINE</div>
                        <h4 className="text-lg font-bold mb-2" style={{ color: C.text }}>{s.title}</h4>
                        <p className="text-xs leading-relaxed" style={{ color: C.muted }}>{s.desc}</p>
                      </div>
                      <div className="mt-6 pt-4 border-t" style={{ borderColor: '#1A2D4A' }}>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-green-400 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span>
                          SYSTEM READY
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* Desktop view: Tabular representation */}
                <div className="hidden md:block overflow-x-auto rounded-2xl border animate-fade-in" style={{ borderColor: C.border, background: C.card }}>
                  <table className="min-w-full divide-y" style={{ divideColor: C.border }}>
                    <thead>
                      <tr style={{ background: '#091325' }}>
                        <th className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider" style={{ color: C.muted }}>Fund Details</th>
                        <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider" style={{ color: C.muted }}>Current NAV</th>
                        <th className="px-6 py-4 text-center text-xs font-bold uppercase tracking-wider" style={{ color: C.muted }}>7-Day NAV Trend</th>
                        <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider" style={{ color: C.muted }}>1-Year Returns</th>
                        <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider" style={{ color: C.muted }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ divideColor: C.border }}>
                      {wishlist.map(item => {
                        const fund = item.fund_details || {};
                        const historyPoints = (fund.nav_history || [])
                          .sort((a, b) => new Date(a.nav_date) - new Date(b.nav_date))
                          .slice(-7)
                          .map(h => parseFloat(h.nav_value));
                        const returns = fund.return_1y !== null && fund.return_1y !== undefined 
                          ? `${fund.return_1y.toFixed(2)}%`
                          : '—';
                        
                        return (
                          <tr key={item.id} className="hover:bg-navy/15 transition-all">
                            <td className="px-6 py-5 whitespace-nowrap">
                              <div className="flex flex-col">
                                <Link href={`/fund/${item.fund_id}`} className="font-bold text-sm sm:text-base hover:text-gold transition-colors" style={{ color: C.text }}>
                                  {item.fund_name}
                                </Link>
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                  <span className="text-xs" style={{ color: C.dim }}>{fund.amc || 'Mutual Fund'} • ISIN: {fund.isin || '—'}</span>
                                  {(() => {
                                    const fundIntel = insights?.fundInsights?.find(f => f.fundId === item.fund_id);
                                    if (!fundIntel) return null;
                                    return (
                                      <>
                                        {fundIntel.momentum?.status && (
                                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded" style={{ background: 'rgba(201, 168, 76, 0.1)', color: C.gold }}>{fundIntel.momentum.status}</span>
                                        )}
                                        {fundIntel.volatility?.level && (
                                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded" style={{ background: 'rgba(138, 155, 187, 0.1)', color: C.dim }}>{fundIntel.volatility.level} Risk</span>
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-5 text-right whitespace-nowrap">
                              <span className="font-mono font-bold text-sm sm:text-base">${fund.nav?.toFixed(2) || '—'}</span>
                              <span className="block text-[10px] mt-0.5" style={{ color: C.dim }}>Updated: {fund.nav_date || '—'}</span>
                            </td>
                            <td className="px-6 py-5 text-center whitespace-nowrap flex items-center justify-center">
                              {renderSparkline(historyPoints)}
                            </td>
                            <td className="px-6 py-5 text-right whitespace-nowrap font-mono font-bold" style={{ color: fund.return_1y >= 0 ? C.green : C.text }}>
                              {returns}
                            </td>
                            <td className="px-6 py-5 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-3">
                                <Link href={`/fund/${item.fund_id}`} className="text-xs px-3 py-1.5 rounded-lg border font-bold hover:bg-navy transition-all" style={{ borderColor: C.border, color: C.text }}>
                                  View Analytics
                                </Link>
                                <button 
                                  onClick={() => toggleWishlist(item.fund_id, item.fund_name)}
                                  className="text-xs px-3 py-1.5 rounded-lg border font-bold hover:bg-red/10 hover:text-red hover:border-red transition-all"
                                  style={{ borderColor: C.border, color: C.muted }}
                                >
                                  Remove
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile view: Stacked card representation */}
                <div className="block md:hidden space-y-4 animate-fade-in">
                  {wishlist.map(item => {
                    const fund = item.fund_details || {};
                    const historyPoints = (fund.nav_history || [])
                      .sort((a, b) => new Date(a.nav_date) - new Date(b.nav_date))
                      .slice(-7)
                      .map(h => parseFloat(h.nav_value));
                    const returns = fund.return_1y !== null && fund.return_1y !== undefined 
                      ? `${fund.return_1y.toFixed(2)}%`
                      : '—';

                    return (
                      <div key={item.id} className="p-5 rounded-2xl border flex flex-col gap-4" style={{ borderColor: C.border, background: C.card }}>
                        <div className="flex justify-between items-start gap-3">
                          <div className="flex flex-col">
                            <Link href={`/fund/${item.fund_id}`} className="font-bold text-base hover:text-gold transition-colors" style={{ color: C.text }}>
                              {item.fund_name}
                            </Link>
                            <div className="flex flex-wrap items-center gap-2 mt-1">
                              <span className="text-xs" style={{ color: C.dim }}>{fund.amc || 'Mutual Fund'}</span>
                              {(() => {
                                const fundIntel = insights?.fundInsights?.find(f => f.fundId === item.fund_id);
                                if (!fundIntel) return null;
                                return (
                                  <>
                                    {fundIntel.momentum?.status && (
                                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded" style={{ background: 'rgba(201, 168, 76, 0.1)', color: C.gold }}>{fundIntel.momentum.status}</span>
                                    )}
                                    {fundIntel.volatility?.level && (
                                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded" style={{ background: 'rgba(138, 155, 187, 0.1)', color: C.dim }}>{fundIntel.volatility.level} Risk</span>
                                    )}
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                          <button 
                            onClick={() => toggleWishlist(item.fund_id, item.fund_name)}
                            className="text-xs px-2.5 py-1.5 rounded-lg border font-bold hover:bg-red/10 hover:text-red hover:border-red transition-all shrink-0"
                            style={{ borderColor: C.border, color: C.muted }}
                          >
                            Remove
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-dashed" style={{ borderColor: C.border }}>
                          <div>
                            <span className="text-[10px] block" style={{ color: C.dim, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Current NAV</span>
                            <span className="font-mono font-bold text-base">${fund.nav?.toFixed(2) || '—'}</span>
                            <span className="block text-[9px]" style={{ color: C.dim }}>{fund.nav_date || '—'}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] block" style={{ color: C.dim, textTransform: 'uppercase', letterSpacing: '0.04em' }}>1-Year Return</span>
                            <span className="font-mono font-bold text-base" style={{ color: fund.return_1y >= 0 ? C.green : C.text }}>{returns}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-dashed" style={{ borderColor: C.border }}>
                          <div>
                            <span className="text-[10px] block mb-1" style={{ color: C.dim, textTransform: 'uppercase', letterSpacing: '0.04em' }}>7-Day NAV Trend</span>
                            {renderSparkline(historyPoints)}
                          </div>
                          <Link href={`/fund/${item.fund_id}`} className="text-xs px-4 py-2.5 rounded-lg border font-bold hover:bg-navy transition-all" style={{ borderColor: C.gold, color: C.gold }}>
                            View Analytics →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 2: 4x Daily Updates */}
        {activeTab === 'updates' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-xl font-bold">Personalized Updates History</h2>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs font-bold text-gold hover:underline"
                  style={{ color: C.gold }}
                >
                  Mark all as read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="py-16 text-center border rounded-2xl" style={{ borderColor: C.border, background: C.card }}>
                <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ background: 'rgba(197,160,89,0.07)', border: `1px solid rgba(197,160,89,0.2)` }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                  </svg>
                </div>
                <p className="font-bold text-base mb-2" style={{ color: C.text }}>Your first report is being prepared.</p>
                <p style={{ color: C.muted, fontSize: '14px', maxWidth: '340px', margin: '0 auto' }}>We compile personalized portfolio intelligence at 9AM, 2PM, 5PM and 9PM daily. Reports appear here once your funds are tracked.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {notifications.map(n => {
                  const dateObj = new Date(n.created_at);
                  const formattedTime = dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                  const formattedDate = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                  const payload = (() => { try { return typeof n.message === 'string' ? JSON.parse(n.message) : (n.message || {}); } catch { return {}; } })();
                  
                  return (
                    <div key={n.id} className="p-6 sm:p-8 rounded-2xl border space-y-6" style={{ background: C.card, borderColor: C.border }}>
                      
                      {/* Report Header */}
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded" style={{ color: C.gold, background: 'rgba(197, 160, 89, 0.1)' }}>
                              Daily Report
                            </span>
                            {!n.is_read && <span className="w-2 h-2 rounded-full bg-red animate-pulse"></span>}
                          </div>
                          <h3 className="text-lg sm:text-xl font-bold" style={{ color: C.text }}>
                            {payload.title || n.title}
                          </h3>
                        </div>
                        <span className="text-[10px] sm:text-xs font-bold uppercase text-right tracking-wider shrink-0" style={{ color: C.dim }}>
                          {formattedDate} • {formattedTime}
                        </span>
                      </div>

                      {/* Partial-safe NAV Performance Cards */}
                      {payload.updates && payload.updates.length > 0 && (
                        <div className="space-y-4">
                          <h4 className="text-[11px] font-bold uppercase tracking-widest border-b pb-2" style={{ color: C.muted, borderColor: C.border }}>
                            Watchlist Analytics
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {payload.updates.map((up, idx) => {
                              const isUp = up.change >= 0;
                              return (
                                <div key={idx} className="p-4 rounded-xl border flex flex-col justify-between" style={{ background: '#091325', borderColor: C.border }}>
                                  <div className="flex justify-between items-start">
                                    <span className="font-bold text-sm line-clamp-1 max-w-[70%]" style={{ color: C.text }}>{up.fund_name}</span>
                                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded" style={{ backgroundColor: isUp ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)', color: isUp ? C.green : C.red }}>
                                      {isUp ? '+' : ''}{up.change_pct?.toFixed(2)}%
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-end mt-4">
                                    <div>
                                      <span className="text-[10px] block" style={{ color: C.muted }}>CURRENT NAV</span>
                                      <span className="font-mono font-bold text-lg">${up.current_nav?.toFixed(2)}</span>
                                    </div>
                                    <div className="shrink-0">
                                      {renderSparkline(up.trend || [])}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Partial-safe News Stream */}
                      {payload.articles && payload.articles.length > 0 && (
                        <div className="space-y-4">
                          <h4 className="text-[11px] font-bold uppercase tracking-widest border-b pb-2" style={{ color: C.muted, borderColor: C.border }}>
                            Market Coverage
                          </h4>
                          <div className="space-y-3">
                            {payload.articles.map((art, idx) => (
                              <div key={idx} className="p-4 rounded-xl border hover:border-gold/20 transition-all" style={{ background: '#091325', borderColor: C.border }}>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: C.gold }}>
                                    {art.source}{art.published_at ? ` · ${new Date(art.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ''}
                                  </span>
                                  {art.sentiment && (
                                    <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded" style={{ 
                                      color: art.sentiment === 'positive' ? C.green : art.sentiment === 'negative' ? C.red : C.text, 
                                      background: art.sentiment === 'positive' ? 'rgba(74, 222, 128, 0.1)' : art.sentiment === 'negative' ? 'rgba(248, 113, 113, 0.1)' : 'rgba(240, 237, 230, 0.1)'
                                    }}>
                                      {art.sentiment === 'positive' ? 'Positive' : art.sentiment === 'negative' ? 'Cautious' : 'Neutral'}
                                    </span>
                                  )}
                                </div>
                                <h5 className="font-bold text-sm mt-1.5 leading-snug" style={{ color: C.text }}>{art.title}</h5>
                                <p className="text-xs mt-1 leading-relaxed" style={{ color: C.muted }}>{art.summary}</p>
                                <a 
                                  href={art.url} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="text-xs font-bold mt-2 inline-block hover:underline"
                                  style={{ color: C.gold }}
                                >
                                  Read Full Article →
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Real-time news feed matching saved funds */}
        {activeTab === 'news' && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold">Matched Portfolio Intelligence Stream</h2>
            {news.length === 0 ? (
              <div className="py-16 text-center border rounded-2xl" style={{ borderColor: C.border, background: C.card }}>
                <p style={{ color: C.muted, fontSize: '15px' }}>No matching news found.</p>
                <p style={{ color: C.dim, fontSize: '13px', marginTop: '4px' }}>Save international mutual funds on the watchlist to compile relevant articles here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {news.map((art, idx) => (
                  <div key={idx} className="p-6 rounded-2xl border flex flex-col justify-between" style={{ background: C.card, borderColor: C.border }}>
                    <div>
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#C5A059]/10" style={{ color: C.gold }}>
                            {art.fund_name || 'GIFT City IFSC'}
                          </span>
                          {art.sentiment && (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded" style={{ 
                              color: art.sentiment === 'positive' ? C.green : art.sentiment === 'negative' ? C.red : C.text, 
                              background: art.sentiment === 'positive' ? 'rgba(74, 222, 128, 0.1)' : art.sentiment === 'negative' ? 'rgba(248, 113, 113, 0.1)' : 'rgba(240, 237, 230, 0.1)'
                            }}>
                              {art.sentiment === 'positive' ? 'Positive' : art.sentiment === 'negative' ? 'Cautious' : 'Neutral'}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px]" style={{ color: C.dim }}>
                          {art.published_at}
                        </span>
                      </div>
                      <h4 className="font-bold text-base sm:text-lg mt-3 leading-snug hover:text-gold transition-colors" style={{ color: C.text }}>
                        {art.title}
                      </h4>
                      <p className="text-xs sm:text-sm mt-2 leading-relaxed" style={{ color: C.muted }}>
                        {art.summary}
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-6 pt-4 border-t border-[#1A2D4A]">
                      <span className="text-xs" style={{ color: C.dim }}>Source: <strong style={{ color: C.muted }}>{art.source}</strong></span>
                      <a 
                        href={art.url} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-xs font-bold hover:underline"
                        style={{ color: C.gold }}
                      >
                        Read Article →
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Portfolio Intelligence */}
        {activeTab === 'insights' && (
          <div className="space-y-6 animate-fade-in">
            {/* Header / Key Takeaways */}
            <div className="p-6 rounded-2xl border" style={{ background: C.card, borderColor: C.border }}>
              <div className="flex items-center gap-3 mb-4">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                </svg>
                <h2 className="text-xl font-bold">Portfolio Intelligence Summary</h2>
              </div>
              
              {(!insights || (!insights.keyTakeaways?.length && !insights.diversification && !insights.sentiment)) ? (
                <p style={{ color: C.muted }} className="text-sm">Add funds to your watchlist to generate a personalized intelligence summary.</p>
              ) : (
                <div className="space-y-4">
                  {(insights.keyTakeaways || []).map((point, idx) => (
                    <div key={idx} className="flex gap-3">
                      <div className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ background: C.gold }}></div>
                      <p className="text-sm md:text-base leading-relaxed" style={{ color: C.text }}>{point}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {insights && (insights.diversification || insights.sentiment || insights.fundInsights?.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Diversification Engine */}
                {insights.diversification && (
                  <div className="p-6 rounded-2xl border flex flex-col" style={{ background: C.card, borderColor: C.border }}>
                    <h3 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: C.muted }}>Portfolio Diversification</h3>
                    <div className="flex items-baseline gap-2 mb-4">
                      <span className="text-3xl font-extrabold" style={{ color: insights.diversification.score > 60 ? C.green : insights.diversification.score > 30 ? C.gold : C.red }}>
                        {insights.diversification.level}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed mb-6" style={{ color: C.text }}>{insights.diversification.summary}</p>
                    
                    <div className="space-y-3 mt-auto">
                      {(insights.diversification.recommendations || []).map((rec, idx) => (
                        <div key={idx} className="p-3 rounded-lg border text-xs leading-relaxed" style={{ background: '#091325', borderColor: C.border, color: C.muted }}>
                          {rec}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sentiment & Telemetry */}
                <div className="space-y-6 flex flex-col">
                  {/* Aggregated Sentiment */}
                  {insights.sentiment && (
                    <div className="p-6 rounded-2xl border" style={{ background: C.card, borderColor: C.border }}>
                      <h3 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: C.muted }}>Aggregated News Sentiment</h3>
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-2xl font-extrabold" style={{ color: insights.sentiment.level === 'Positive' ? C.green : insights.sentiment.level === 'Cautious' ? C.red : C.text }}>
                          {insights.sentiment.level}
                        </span>
                        <div className="flex gap-2 text-xs font-bold font-mono">
                          <span className="px-2 py-1 rounded" style={{ background: 'rgba(74, 222, 128, 0.1)', color: C.green }}>+{insights.sentiment.positiveCount || 0}</span>
                          <span className="px-2 py-1 rounded" style={{ background: 'rgba(248, 113, 113, 0.1)', color: C.red }}>-{insights.sentiment.negativeCount || 0}</span>
                        </div>
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: C.muted }}>{insights.sentiment.summary}</p>
                    </div>
                  )}

                  {/* Fund-Level Volatility */}
                  {insights.fundInsights && insights.fundInsights.length > 0 && (
                    <div className="p-6 rounded-2xl border flex-grow" style={{ background: C.card, borderColor: C.border }}>
                      <h3 className="text-sm font-bold uppercase tracking-widest mb-4" style={{ color: C.muted }}>Fund Telemetry</h3>
                      <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                        {insights.fundInsights.map((fund, idx) => (
                          <div key={idx} className="p-3 border rounded-xl" style={{ borderColor: C.border, background: '#091325' }}>
                            <div className="flex justify-between items-start mb-2">
                              <span className="text-sm font-bold" style={{ color: C.text }}>{fund.fundName}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              {fund.momentum && (
                                <div>
                                  <span style={{ color: C.dim }} className="block mb-1">Momentum</span>
                                  <span style={{ color: fund.momentum.status === 'Bullish' ? C.green : fund.momentum.status === 'Bearish' ? C.red : C.muted }}>
                                    {fund.momentum.status} ({fund.momentum.changePct > 0 ? '+' : ''}{fund.momentum.changePct?.toFixed(1) || '0.0'}%)
                                  </span>
                                </div>
                              )}
                              {fund.volatility && (
                                <div>
                                  <span style={{ color: C.dim }} className="block mb-1">Volatility</span>
                                  <span style={{ color: fund.volatility.level === 'Low' ? C.green : fund.volatility.level === 'High' ? C.red : C.muted }}>
                                    {fund.volatility.level} Risk
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
