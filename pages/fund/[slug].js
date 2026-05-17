import Head from 'next/head'
import Link from 'next/link'
import { LineChart, Line, XAxis, YAxis, Tooltip as RTooltip, ResponsiveContainer, CartesianGrid, Area, AreaChart } from 'recharts'
import { useEffect } from 'react'
import useSWR, { mutate } from 'swr'
import { fetcher } from '../../lib/fetcher'
import Header from '../../components/Header'
import ConsultCTA from '../../components/ConsultCTA'
import Tooltip from '../../components/Tooltip'
import { supabase } from '../../lib/supabase'
import { mapFundData } from '../../lib/dataMapper'

// ─── SSG: Build every fund page at deploy time ────────────────────────
export async function getStaticPaths() {
  const { data: funds, error } = await supabase
    .from('funds')
    .select('slug')
    .eq('is_active', true);

  if (error) {
    console.error('Error fetching paths:', error);
    return { paths: [], fallback: 'blocking' };
  }

  const paths = (funds || []).map(f => ({ params: { slug: f.slug } }))
  return { paths, fallback: 'blocking' }
}

export async function getStaticProps({ params }) {
  const { data: fund, error } = await supabase
    .from('funds')
    .select('*, nav_history(*)')
    .eq('slug', params.slug)
    .eq('is_active', true)
    .order('nav_date', { referencedTable: 'nav_history', ascending: true })
    .single();

  if (error || !fund) {
    return { notFound: true }
  }

  return { 
    props: { 
      fund: mapFundData(fund) 
    }, 
    revalidate: 60 // ISR: rebuild every 60 seconds for faster updates
  }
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

function ReturnRow({ period, value, termKey }) {
  const positive = value > 0
  return (
    <div className="flex justify-between items-center py-4 border-b" style={{ borderColor: '#1E3358' }}>
      <span className="font-medium" style={{ color: '#8A9BBB', fontSize: '16px' }}>
        <Tooltip term={termKey || period}><span>{period} Returns</span></Tooltip>
      </span>
      <div className="flex items-center gap-4">
        {value !== null && value !== undefined ? (
          <span className={`font-semibold ${positive ? 'return-positive' : 'return-negative'}`} style={{ fontSize: '18px' }}>
            {positive ? '+' : ''}{value}%
          </span>
        ) : (
          <span style={{ color: '#8A9BBB', fontSize: '18px' }}>—</span>
        )}
      </div>
    </div>
  )
}

function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg px-5 py-3" style={{ background: '#1A2D52', border: '1px solid #1E3358', fontSize: '15px' }}>
        <div style={{ color: '#8A9BBB' }}>{label}</div>
        <div className="font-semibold mt-1" style={{ color: '#E4C572', fontSize: '17px' }}>NAV: ${payload[0]?.value?.toFixed(2)}</div>
      </div>
    )
  }
  return null
}

export default function FundPage({ fund: initialFund }) {
  const { data } = useSWR(
    `/api/funds?slug=${initialFund.slug}`,
    fetcher,
    {
      fallbackData: { fund: initialFund },
      refreshInterval: 5000,
      revalidateOnFocus: true,
    }
  );

  const fund = data?.fund || initialFund;

  useEffect(() => {
    const channel = supabase
      .channel(`fund-realtime-${fund.slug}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'funds', filter: `slug=eq.${fund.slug}` },
        () => {
          mutate(`/api/funds?slug=${fund.slug}`);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fund.slug]);

  // Log telemetry view for personalized AI insights
  useEffect(() => {
    try {
      const MAX_VIEWED = 5;
      const stored = localStorage.getItem('gct_viewed_funds');
      let viewedSlugs = stored ? stored.split(',') : [];
      // Remove it if it exists to append it to the front
      viewedSlugs = viewedSlugs.filter(s => s !== fund.slug);
      viewedSlugs.unshift(fund.slug);
      // Keep only recent MAX_VIEWED
      if (viewedSlugs.length > MAX_VIEWED) {
        viewedSlugs = viewedSlugs.slice(0, MAX_VIEWED);
      }
      localStorage.setItem('gct_viewed_funds', viewedSlugs.join(','));
    } catch (e) {
      console.warn('Telemetry persistence failed', e);
    }
  }, [fund.slug]);
  const riskColor = fund.risk === 'Very High' ? 'text-red-400' : 
                   fund.risk === 'High' ? 'text-orange-400' :
                   fund.risk === 'Moderate-High' ? 'text-yellow-400' :
                   fund.risk === 'Moderate' ? 'text-blue-400' : 'text-green-400'
  const hasChart = fund.navHistory && fund.navHistory.length >= 1
  const hasFullChart = fund.navHistory && fund.navHistory.length >= 2

  const statusLabel = { open: 'Open', nfo: 'NFO Active', closed: 'Closed', upcoming: 'Upcoming' }[fund.status]
  const statusClass = { open: 'badge-open', nfo: 'badge-nfo', closed: 'badge-closed', upcoming: 'badge-upcoming' }[fund.status]

  const title = `${fund.name} — NAV, Returns & Performance | Thefynprint GIFT City Tracker`
  const description = `${fund.name} by ${fund.amc}. Current NAV: ${fund.nav ? `$${fund.nav}` : 'See tracker'}. ${fund.returns['1Y'] ? `1-year returns: ${fund.returns['1Y']}%.` : ''} ${fund.description?.substring(0, 120)}`

  const schemaProduct = {
    "@context": "https://schema.org",
    "@type": "FinancialProduct",
    "name": fund.name,
    "description": fund.description,
    "provider": { "@type": "Organization", "name": fund.amc },
    "currency": fund.currency,
    "url": `https://gift-city-tracker.vercel.app/fund/${fund.id}`,
    ...(fund.isin && fund.isin !== 'TBA' && { "identifier": fund.isin }),
    ...(fund.returns['1Y'] && { "annualPercentageRate": fund.returns['1Y'] }),
  }

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <link rel="canonical" href={`https://gift-city-tracker.vercel.app/fund/${fund.id}`} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaProduct) }}
        />
      </Head>

      <div style={{ background: '#060E1F', minHeight: '100vh' }}>
        <Header />

        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">

          {/* Breadcrumb */}
          <nav className="mb-6" style={{ color: '#8A9BBB', fontSize: '15px' }}>
            <Link href="/" className="hover:text-white transition-colors">GIFT City Tracker</Link>
            <span className="mx-2">›</span>
            <span style={{ color: '#F0EDE6' }}>{fund.shortName}</span>
          </nav>

          {/* ── Fund Header ────────────────────────────────────────── */}
          <div className="rounded-2xl border mb-8" style={{ background: '#122040', borderColor: '#1E3358', padding: '32px' }}>
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="font-medium mb-2" style={{ color: '#C9A84C', fontSize: '15px' }}>{fund.amc}</div>
                <h1 className="font-semibold mb-4" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '34px', lineHeight: 1.3 }}>
                  {fund.name}
                </h1>
                <div className="flex flex-wrap gap-3 items-center">
                  <span className={`${statusClass} rounded-full font-semibold`}>{statusLabel}</span>
                  <span style={{ color: '#8A9BBB', fontSize: '15px' }}>📂 {fund.type} · {fund.subtype}</span>
                  <span style={{ color: '#8A9BBB', fontSize: '15px' }}>💵 {fund.currency}</span>
                  <span className={`font-medium ${riskColor}`} style={{ fontSize: '15px' }}>
                    <Tooltip term="Risk"><span>⚡ {fund.risk} Risk</span></Tooltip>
                  </span>
                </div>
              </div>

              {/* NAV box */}
              <div className="rounded-xl p-6 text-right border" style={{ background: '#0B1628', borderColor: '#1E3358', minWidth: '180px' }}>
                <div className="mb-1" style={{ color: '#8A9BBB', fontSize: '14px' }}>
                  <Tooltip term="NAV"><span>Daily NAV</span></Tooltip>
                </div>
                {fund.status === 'nfo' ? (
                  <div className="font-semibold" style={{ fontFamily: 'Cormorant Garamond', color: '#E4C572', fontSize: '34px' }}>
                    ${fund.nfoPrice?.toFixed(2)}
                  </div>
                ) : fund.nav ? (
                  <div className="font-semibold" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '34px' }}>
                    ${fund.nav.toFixed(2)}
                  </div>
                ) : (
                  <div style={{ color: '#8A9BBB', fontSize: '28px' }}>—</div>
                )}
                {fund.navDate && (
                  <div className="mt-1" style={{ color: '#8A9BBB', fontSize: '14px' }}>
                    Last updated: {formatDate(fund.navDate)}
                  </div>
                )}
                
                {/* AI Telemetry Header Overlays */}
                {(() => {
                  if (!fund.navHistory || fund.navHistory.length < 2) return null;
                  
                  const historyPoints = [...fund.navHistory].sort((a,b) => new Date(a.nav_date) - new Date(b.nav_date));
                  const recent = historyPoints.slice(-7).map(h => parseFloat(h.nav_value));
                  
                  const sum = recent.reduce((a,b) => a+b, 0);
                  const avg = sum / recent.length;
                  const latest = recent[recent.length-1];
                  const changePct = ((latest - avg) / avg) * 100;
                  
                  let momColor = '#8A9BBB'; let momLabel = 'Stable';
                  if (changePct > 0.5) { momColor = '#4ADE80'; momLabel = 'Bullish'; }
                  else if (changePct < -0.5) { momColor = '#F87171'; momLabel = 'Bearish'; }
                  
                  let volColor = '#4ADE80'; let volLabel = 'Low Risk';
                  if (recent.length >= 3) {
                    const variance = recent.reduce((a,b) => a + Math.pow(b - avg, 2), 0) / recent.length;
                    const ratio = Math.sqrt(variance) / avg;
                    if (ratio > 0.03) { volColor = '#F87171'; volLabel = 'High Volatility'; }
                    else if (ratio > 0.01) { volColor = '#C5A059'; volLabel = 'Moderate Volatility'; }
                  }
                  
                  return (
                    <div className="mt-4 flex flex-col gap-2 border-t pt-3 text-left" style={{ borderColor: '#1E3358' }}>
                      <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                        <span style={{ color: '#8A9BBB' }}>Momentum</span>
                        <span style={{ color: momColor, background: `${momColor}15`, padding: '2px 6px', borderRadius: '4px' }}>{momLabel}</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider">
                        <span style={{ color: '#8A9BBB' }}>Volatility</span>
                        <span style={{ color: volColor, background: `${volColor}15`, padding: '2px 6px', borderRadius: '4px' }}>{volLabel}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Description */}
            <p className="mt-6 leading-relaxed" style={{ color: '#8A9BBB', fontSize: '17px' }}>{fund.description}</p>

            {/* Highlights */}
            <div className="flex flex-wrap gap-3 mt-5">
              {fund.highlights?.map(h => (
                <span key={h} className="rounded-full" style={{ background: 'rgba(201,168,76,0.1)', color: '#E4C572', border: '1px solid rgba(201,168,76,0.2)', fontSize: '15px', padding: '6px 16px' }}>
                  ✓ {h}
                </span>
              ))}
            </div>

            {/* CTA row */}
            <div className="mt-6 flex flex-wrap gap-4">
              <a
                href={fund.consultUrl || 'https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment'}
                target="_blank"
                rel="noopener noreferrer"
                className="fund-card-cta"
                style={{ width: 'auto', padding: '14px 32px' }}
              >
                📞 Book Free Consultation
              </a>
            </div>
          </div>

          {/* ── Returns & Details grid ─────────────────────────────── */}
          <div className="grid md:grid-cols-2 gap-8 mb-8">
            {/* Returns table */}
            <div className="rounded-xl p-7 border" style={{ background: '#122040', borderColor: '#1E3358' }}>
              <h2 className="font-semibold mb-5" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '24px' }}>
                <Tooltip term="Returns"><span>Performance Returns</span></Tooltip>
              </h2>
              <ReturnRow period="1 Month" value={fund.returns['1M']} termKey="1M" />
              <ReturnRow period="3 Months" value={fund.returns['3M']} termKey="3M" />
              <ReturnRow period="6 Months" value={fund.returns['6M']} termKey="6M" />
              <ReturnRow period="1 Year" value={fund.returns['1Y']} termKey="1Y" />
              <ReturnRow period="Since Inception" value={fund.returns['SI']} termKey="SI" />
              <p className="mt-5" style={{ color: '#8A9BBB', fontSize: '14px' }}>
                *Returns are absolute. Past performance is not indicative of future results.
              </p>
            </div>

            {/* Fund Details */}
            <div className="rounded-xl p-7 border" style={{ background: '#122040', borderColor: '#1E3358' }}>
              <h2 className="font-semibold mb-5" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '24px' }}>
                Fund Details
              </h2>
              {[
                { label: 'AMC', value: fund.amc, tooltip: null },
                { label: 'ISIN', value: fund.isin || '—', tooltip: 'ISIN' },
                { label: 'Inception Date', value: fund.inceptionDate ? formatDate(fund.inceptionDate) : 'Pending', tooltip: null },
                { label: 'AUM', value: fund.aum ? `$${fund.aum} Crore` : '—', tooltip: 'AUM' },
                { label: 'Expense Ratio', value: fund.expenseRatio ? `${fund.expenseRatio}%` : '—', tooltip: 'Expense Ratio' },
                { label: 'Benchmark', value: fund.benchmark || '—', tooltip: 'Benchmark' },
                { label: 'Min Investment', value: fund.minInvestment ? `₹${fund.minInvestment.toLocaleString('en-IN')}` : '₹5,00,000', tooltip: 'Min Investment' },
                { label: 'Currency', value: fund.currency, tooltip: null },
              ].map(row => (
                <div key={row.label} className="flex justify-between py-3 border-b" style={{ borderColor: '#1E3358' }}>
                  <span style={{ color: '#8A9BBB', fontSize: '15px' }}>
                    {row.tooltip ? <Tooltip term={row.tooltip}><span>{row.label}</span></Tooltip> : row.label}
                  </span>
                  <span className="font-medium text-right" style={{ color: '#F0EDE6', fontSize: '15px' }}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Closed Fund Notice ──────────────────────────────────── */}
          {fund.status === 'closed' && fund.closedReason && (
            <div className="rounded-xl border px-7 py-5 mb-8" style={{ background: 'rgba(239,68,68,0.06)', borderColor: 'rgba(239,68,68,0.25)' }}>
              <div className="font-semibold mb-1" style={{ color: '#f87171', fontSize: '15px' }}>⛔ Fund Closed</div>
              <p style={{ color: '#8A9BBB', fontSize: '15px' }}>{fund.closedReason}</p>
            </div>
          )}

          {/* ── NAV Chart ──────────────────────────────────────────── */}
          {hasChart && (
            <div className="rounded-xl p-7 border mb-8" style={{ background: '#122040', borderColor: '#1E3358' }}>
              <h2 className="font-semibold mb-6" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '24px' }}>
                <Tooltip term="NAV"><span>NAV History</span></Tooltip>
              </h2>
              {hasFullChart ? (
              <ResponsiveContainer width="100%" height={320}>
                <AreaChart data={fund.navHistory} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                  <defs>
                    <linearGradient id="navGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C9A84C" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#C9A84C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E3358" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#8A9BBB', fontSize: 13 }}
                    axisLine={{ stroke: '#1E3358' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#8A9BBB', fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={v => `$${v}`}
                    domain={['auto', 'auto']}
                  />
                  <RTooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="nav"
                    stroke="#C9A84C"
                    strokeWidth={2.5}
                    fill="url(#navGradient)"
                    dot={false}
                    activeDot={{ r: 6, fill: '#E4C572', stroke: '#C9A84C', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center" style={{ height: '120px', color: '#8A9BBB', fontSize: '15px' }}>
                  📈 Chart available after more NAV data is recorded (need at least 2 data points)
                </div>
              )}
            </div>
          )}

          {/* ── NFO Info (if applicable) ────────────────────────────── */}
          {fund.status === 'nfo' && (
            <div className="rounded-xl border p-7 mb-8" style={{ background: 'rgba(201,168,76,0.06)', borderColor: 'rgba(201,168,76,0.3)' }}>
              <h2 className="font-semibold mb-4" style={{ fontFamily: 'Cormorant Garamond', color: '#E4C572', fontSize: '24px' }}>
                <Tooltip term="NFO"><span>NFO Details</span></Tooltip>
              </h2>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <div style={{ color: '#8A9BBB', fontSize: '14px' }}>Opens</div>
                  <div className="font-semibold" style={{ color: '#F0EDE6', fontSize: '18px' }}>{formatDate(fund.nfoOpenDate)}</div>
                </div>
                <div>
                  <div style={{ color: '#8A9BBB', fontSize: '14px' }}>Closes</div>
                  <div className="font-semibold" style={{ color: '#F0EDE6', fontSize: '18px' }}>{formatDate(fund.nfoCloseDate)}</div>
                </div>
                <div>
                  <div style={{ color: '#8A9BBB', fontSize: '14px' }}>NFO Price</div>
                  <div className="font-semibold" style={{ color: '#E4C572', fontSize: '18px' }}>${fund.nfoPrice?.toFixed(2)}</div>
                </div>
              </div>
            </div>
          )}

          {/* ── CTA ────────────────────────────────────────────────── */}
          <ConsultCTA variant="inline" />

          {/* ── Related funds ──────────────────────────────────────── */}
          <div className="mt-10">
            <div className="gold-line"></div>
            <h2 className="font-semibold mb-6" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '24px' }}>
              Other GIFT City Funds
            </h2>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/"
                className="rounded-lg border transition-colors"
                style={{ borderColor: '#C9A84C', color: '#C9A84C', background: 'transparent', fontSize: '15px', padding: '12px 20px', minHeight: '48px', display: 'inline-flex', alignItems: 'center' }}
              >
                View All Funds →
              </Link>
            </div>
          </div>

        </main>

        <footer className="border-t py-8 px-6 text-center mt-10" style={{ borderColor: '#1E3358', color: '#8A9BBB', fontSize: '15px' }}>
          <p>NAV data sourced from AMFI. Returns are indicative and past performance does not guarantee future results.</p>
          <p className="mt-2">© 2025 Thefynprint · <a href="https://thefynprint.com" style={{ color: '#C9A84C' }}>thefynprint.com</a></p>
        </footer>
      </div>
    </>
  )
}