import Link from 'next/link'
import Tooltip from './Tooltip'

// Inlined from data/funds.js to remove legacy static file dependency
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

export default function FundCard({ fund }) {
  const riskColor = RISK_COLORS[fund.risk] || 'text-gray-400'

  return (
    <div className="fund-card rounded-xl border flex flex-col" style={{ background: '#122040', borderColor: '#1E3358', padding: '28px', height: '100%' }}>
      {/* Top row: AMC + Status */}
      <div className="flex items-start justify-between mb-4 gap-3">
        <div>
          <div className="font-medium mb-1" style={{ color: '#C9A84C', fontSize: '14px' }}>{fund.amc}</div>
          <Link href={`/fund/${fund.id}`}>
            <h3 className="font-semibold leading-snug" style={{ 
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

      {/* Closed warning */}
      {fund.status === 'closed' && fund.closedReason && (
        <div className="mt-4 px-4 py-3 rounded-lg" style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', fontSize: '15px' }}>
          {fund.closedReason}
        </div>
      )}

      {/* NFO countdown */}
      {fund.status === 'nfo' && (
        <div className="mt-4 px-4 py-3 rounded-lg text-center" style={{ background: 'rgba(201,168,76,0.1)', color: '#E4C572', fontSize: '15px' }}>
          📅 NFO Open: {formatDate(fund.nfoOpenDate)} → Closes: {formatDate(fund.nfoCloseDate)}
        </div>
      )}

      {/* Actions row */}
      <div className="mt-auto flex flex-col sm:flex-row gap-3">
        <Link href={`/fund/${fund.id}`} className="fund-card-cta" style={{ background: 'transparent', border: '1.5px solid #C9A84C', color: '#C9A84C' }}>
          View Details →
        </Link>
        <a
          href={fund.consultUrl || 'https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment'}
          target="_blank"
          rel="noopener noreferrer"
          className="fund-card-cta"
          onClick={(e) => e.stopPropagation()}
        >
          📞 Book Free Call
        </a>
      </div>
    </div>
  )
}