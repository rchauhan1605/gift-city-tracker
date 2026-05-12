// components/FundCard.js
import Link from 'next/link'
import { useState, useEffect } from 'react'
import Tooltip from './Tooltip'
import { getStoredUser } from '../lib/userIdentity'

const RISK_COLORS = {
  'Low': 'text-green-400',
  'Moderate': 'text-blue-400',
  'Moderate-High': 'text-yellow-400',
  'High': 'text-orange-400',
  'Very High': 'text-red-400',
}

function ReturnBadge({ label, value }) {
  if (value === null || value === undefined) {
    return (
      <div className="text-center">
        <div className="mb-1" style={{ color: '#8A9BBB', fontSize: '14px' }}>
          <Tooltip term={label}><span>{label}</span></Tooltip>
        </div>
        <div className="font-medium" style={{ color: '#8A9BBB', fontSize: '17px' }}>—</div>
      </div>
    )
  }
  const colorClass = value > 0 ? 'return-positive' : value < 0 ? 'return-negative' : 'return-neutral'
  return (
    <div className="text-center">
      <div className="mb-1" style={{ color: '#8A9BBB', fontSize: '14px' }}>
        <Tooltip term={label}><span>{label}</span></Tooltip>
      </div>
      <div className={`font-semibold ${colorClass}`} style={{ fontSize: '17px' }}>
        {value > 0 ? '+' : ''}{value}%
      </div>
    </div>
  )
}

function StatusBadge({ status, nfoCloseDate }) {
  if (status === 'open') return <span className="badge-open rounded-full font-semibold">● OPEN</span>
  if (status === 'nfo') return (
    <span className="badge-nfo rounded-full font-semibold">
      ✦ NFO {nfoCloseDate ? `till ${nfoCloseDate}` : ''}
    </span>
  )
  if (status === 'closed') return <span className="badge-closed rounded-full font-semibold">✕ CLOSED</span>
  return <span className="badge-upcoming rounded-full font-semibold">◎ UPCOMING</span>
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return dateStr
  }
}

export default function FundCard({ fund, isSavedInitially = false }) {
  const riskColor = RISK_COLORS[fund.risk] || 'text-gray-400'
  const [isSaved, setIsSaved] = useState(isSavedInitially)
  const [showPrompt, setShowPrompt] = useState(false)

  // Load wishlist state on mount from API
  useEffect(() => {
    const checkSaved = async () => {
      const user = getStoredUser()
      if (!user) return

      try {
        const res = await fetch(`/api/wishlist/get?email=${user.email}`)
        const data = await res.json()
        if (res.ok && data.wishlist) {
          const saved = data.wishlist.some(item => item.fund_id === fund.id)
          setIsSaved(saved)
        }
      } catch (err) {
        console.error('Failed to load wishlist state:', err)
      }
    }
    checkSaved()
  }, [fund.id])

  const toggleWishlist = async (e) => {
    e.preventDefault()
    e.stopPropagation()

    const user = getStoredUser()
    if (!user) {
      setShowPrompt(true)
      setTimeout(() => setShowPrompt(false), 3000)
      return
    }

    // Optimistic UI
    const nextState = !isSaved
    setIsSaved(nextState)

    // Trigger micro-toast via custom event
    const event = new CustomEvent('gcf-toast', {
      detail: { 
        message: nextState ? `♥ ${fund.name} saved` : `Removed ${fund.name}`,
      }
    })
    window.dispatchEvent(event)

    try {
      const res = await fetch('/api/wishlist/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fund_id: fund.id, fund_name: fund.name, email: user.email })
      })
      if (!res.ok) {
        // Rollback on error
        setIsSaved(!nextState)
      }
    } catch (err) {
      setIsSaved(!nextState)
    }
  }

  return (
    <div className="fund-card rounded-xl border flex flex-col relative group" style={{ background: '#122040', borderColor: '#1E3358', padding: '28px', height: '100%' }}>
      
      {/* Heart Icon Button */}
      <div className="absolute top-4 right-4 z-10">
        <button 
          onClick={toggleWishlist}
          className="p-2 rounded-full transition-all duration-200 hover:scale-110"
          style={{ background: 'rgba(6, 14, 31, 0.4)', backdropFilter: 'blur(4px)' }}
          aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
        >
          {isSaved ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#C5A059" stroke="#C5A059" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A9BBB" strokeWidth="2" className="group-hover:stroke-white">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          )}
        </button>

        {showPrompt && (
          <div className="absolute top-full right-0 mt-2 bg-gold text-navy px-3 py-1.5 rounded-lg text-xs font-bold animate-bounce whitespace-nowrap shadow-xl" style={{ backgroundColor: '#C5A059', color: '#060E1F' }}>
            Sign in to save funds
          </div>
        )}
      </div>

      {/* Top row: AMC + Status */}
      <div className="flex items-start justify-between mb-4 gap-3 pr-10">
        <div>
          <div className="font-medium mb-1" style={{ color: '#C9A84C', fontSize: '14px' }}>{fund.amc}</div>
          <Link href={`/fund/${fund.id}`}>
            <h3 className="font-semibold leading-snug hover:text-gold transition-colors" style={{ 
              color: '#F0EDE6', 
              fontFamily: 'DM Sans', 
              fontSize: '19px', 
              lineHeight: 1.4,
              minHeight: '60px',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}>
              {fund.name}
            </h3>
          </Link>
        </div>
        <div className="shrink-0 pt-0.5">
          <StatusBadge status={fund.status} nfoCloseDate={fund.nfoCloseDate} />
        </div>
      </div>

      {/* Meta row */}
      <div className="flex flex-wrap gap-3 mb-5" style={{ color: '#8A9BBB', fontSize: '15px' }}>
        <span className="flex items-center gap-1.5">
          📂 {fund.type} · {fund.subtype}
        </span>
        <span className="flex items-center gap-1.5">
          💵 {fund.currency}
        </span>
        <span className={`flex items-center gap-1.5 font-medium ${riskColor}`}>
          <Tooltip term="Risk"><span>⚡ {fund.risk} Risk</span></Tooltip>
        </span>
      </div>

      {/* NAV with Last Updated */}
      <div className="flex items-end justify-between mb-5">
        <div>
          <div className="mb-1" style={{ color: '#8A9BBB', fontSize: '14px' }}>
            <Tooltip term="NAV"><span>Daily NAV</span></Tooltip>
          </div>
          {fund.status === 'nfo' ? (
            <div className="font-semibold" style={{ color: '#E4C572', fontFamily: 'Cormorant Garamond', fontSize: '28px' }}>
              NFO @ ${fund.nfoPrice?.toFixed(2)}
            </div>
          ) : fund.nav ? (
            <div>
              <div className="font-semibold" style={{ color: '#F0EDE6', fontFamily: 'Cormorant Garamond', fontSize: '28px' }}>
                ${fund.nav?.toFixed(2)}
              </div>
              <div style={{ color: '#8A9BBB', fontSize: '13px', marginTop: '2px' }}>
                Last updated: {formatDate(fund.navDate)}
              </div>
            </div>
          ) : (
            <div style={{ color: '#8A9BBB', fontSize: '22px' }}>—</div>
          )}
        </div>
        {fund.aum && (
          <div className="text-right">
            <div className="mb-1" style={{ color: '#8A9BBB', fontSize: '14px' }}>
              <Tooltip term="AUM"><span>AUM</span></Tooltip>
            </div>
            <div className="font-medium" style={{ color: '#F0EDE6', fontSize: '17px' }}>${fund.aum} Cr</div>
          </div>
        )}
      </div>

      {/* Returns grid */}
      <div className="grid grid-cols-4 gap-3 pt-5 border-t" style={{ borderColor: '#1E3358' }}>
        <ReturnBadge label="1M" value={fund.returns['1M']} />
        <ReturnBadge label="3M" value={fund.returns['3M']} />
        <ReturnBadge label="6M" value={fund.returns['6M']} />
        <ReturnBadge label="1Y" value={fund.returns['1Y']} />
      </div>

      {/* Actions row */}
      <div className="mt-auto flex flex-col sm:flex-row gap-3 pt-6">
        <Link href={`/fund/${fund.id}`} className="fund-card-cta flex-1 text-center py-3" style={{ background: 'transparent', border: '1.5px solid #C9A84C', color: '#C9A84C', borderRadius: '8px', fontSize: '15px', fontWeight: 600 }}>
          View Details
        </Link>
        <a
          href={fund.consultUrl || 'https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment'}
          target="_blank"
          rel="noopener noreferrer"
          className="fund-card-cta flex-1 text-center py-3"
          style={{ background: '#C9A84C', color: '#060E1F', borderRadius: '8px', fontSize: '15px', fontWeight: 700 }}
          onClick={(e) => e.stopPropagation()}
        >
          Book Free Call
        </a>
      </div>

      <style>{`
        .return-positive { color: #22C55E; }
        .return-negative { color: #EF4444; }
        .return-neutral { color: #8A9BBB; }
        .badge-open { background: rgba(34, 197, 94, 0.1); color: #22C55E; padding: 4px 12px; font-size: 11px; }
        .badge-nfo { background: rgba(201, 168, 76, 0.1); color: #E4C572; padding: 4px 12px; font-size: 11px; }
        .badge-closed { background: rgba(239, 68, 68, 0.1); color: #EF4444; padding: 4px 12px; font-size: 11px; }
        .badge-upcoming { background: rgba(138, 155, 187, 0.1); color: #8A9BBB; padding: 4px 12px; font-size: 11px; }
      `}</style>
    </div>
  )
}