import Head from 'next/head'
import { useState, useMemo } from 'react'
import useSWR from 'swr'
import { fetcher } from '../lib/fetcher'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'
import Header from '../components/Header'
import ConsultCTA from '../components/ConsultCTA'
import { supabase } from '../lib/supabase'
import { mapFundData } from '../lib/dataMapper'

export async function getStaticProps() {
  const { data: rawFunds, error } = await supabase
    .from('funds')
    .select('*, nav_history(*)')
    .eq('is_active', true)
    .order('nav_date', { referencedTable: 'nav_history', ascending: true });

  if (error) {
    console.error('Error fetching funds for comparison:', error);
  }

  const allFunds = (rawFunds || []).map(mapFundData);

  return {
    props: { allFunds },
    revalidate: 30, // ISR: rebuild every 30 seconds as fallback
  }
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return dateStr
  }
}

function CompareRow({ label, val1, val2, highlight }) {
  return (
    <div className="grid grid-cols-3 gap-4 py-4 border-b" style={{ borderColor: '#1E3358' }}>
      <div className="font-medium" style={{ color: '#8A9BBB', fontSize: '15px' }}>{label}</div>
      <div className={`text-center font-medium ${highlight === 1 ? 'font-semibold' : ''}`} style={{ color: highlight === 1 ? '#C9A84C' : '#F0EDE6', fontSize: '16px' }}>
        {val1}
      </div>
      <div className={`text-center font-medium ${highlight === 2 ? 'font-semibold' : ''}`} style={{ color: highlight === 2 ? '#C9A84C' : '#F0EDE6', fontSize: '16px' }}>
        {val2}
      </div>
    </div>
  )
}

function ReturnCompareRow({ label, val1, val2 }) {
  const better = (val1 !== null && val2 !== null) ? (val1 > val2 ? 1 : val2 > val1 ? 2 : 0) : 0
  const fmt = v => v !== null && v !== undefined ? `${v > 0 ? '+' : ''}${v}%` : '—'
  return <CompareRow label={label} val1={fmt(val1)} val2={fmt(val2)} highlight={better} />
}

function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg px-5 py-3" style={{ background: '#1A2D52', border: '1px solid #1E3358' }}>
        <div style={{ color: '#8A9BBB', fontSize: '14px' }}>{label}</div>
        {payload.map((p, i) => (
          <div key={i} className="font-semibold mt-1" style={{ color: p.color, fontSize: '15px' }}>
            {p.name}: ${p.value?.toFixed(2)}
          </div>
        ))}
      </div>
    )
  }
  return null
}

export default function ComparePage({ allFunds: initialFunds }) {
  const { data } = useSWR('/api/funds', fetcher, {
    fallbackData: { funds: initialFunds },
    refreshInterval: 5000,
    revalidateOnFocus: true,
  });
  const fundData = data?.funds || initialFunds;
  const [fund1Id, setFund1Id] = useState('')
  const [fund2Id, setFund2Id] = useState('')

  const fund1 = useMemo(() => fundData.find(f => f.id === fund1Id), [fund1Id, fundData])
  const fund2 = useMemo(() => fundData.find(f => f.id === fund2Id), [fund2Id, fundData])

  const bothSelected = fund1 && fund2

  // Merge NAV histories for chart overlay
  const chartData = useMemo(() => {
    if (!fund1 || !fund2) return []
    const allDates = new Set([
      ...(fund1.navHistory || []).map(h => h.date),
      ...(fund2.navHistory || []).map(h => h.date),
    ])
    return Array.from(allDates).sort().map(date => {
      const h1 = fund1.navHistory?.find(h => h.date === date)
      const h2 = fund2.navHistory?.find(h => h.date === date)
      return { date, [fund1.shortName]: h1?.nav || null, [fund2.shortName]: h2?.nav || null }
    })
  }, [fund1, fund2])

  const title = 'Compare GIFT City Funds — Side by Side | Thefynprint'
  const description = 'Compare two GIFT City outbound funds side by side. Analyze NAV, performance returns, risk levels, and expense ratios with our interactive comparison tool and chart overlay.'

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href="https://gift-city-tracker.vercel.app/compare" />
      </Head>

      <div style={{ background: '#060E1F', minHeight: '100vh' }}>
        <Header />

        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="gold-line"></div>
          <h1 className="font-semibold mb-3" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '36px', lineHeight: 1.2 }}>
            Compare Funds
          </h1>
          <p className="mb-8" style={{ color: '#8A9BBB', fontSize: '17px' }}>
            Select two GIFT City funds to compare side by side — returns, risk, fees, and NAV history.
          </p>

          {/* Fund selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
            <div>
              <label className="block mb-2 font-medium" style={{ color: '#8A9BBB', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Fund 1</label>
              <select
                value={fund1Id}
                onChange={e => setFund1Id(e.target.value)}
                className="compare-select"
              >
                <option value="">Select a fund...</option>
                {fundData.map(f => (
                  <option key={f.id} value={f.id} disabled={f.id === fund2Id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block mb-2 font-medium" style={{ color: '#8A9BBB', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Fund 2</label>
              <select
                value={fund2Id}
                onChange={e => setFund2Id(e.target.value)}
                className="compare-select"
              >
                <option value="">Select a fund...</option>
                {fundData.map(f => (
                  <option key={f.id} value={f.id} disabled={f.id === fund1Id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!bothSelected && (
            <div className="text-center py-20 rounded-xl border" style={{ background: '#122040', borderColor: '#1E3358' }}>
              <div style={{ fontSize: '48px' }} className="mb-4">⚖️</div>
              <p style={{ color: '#8A9BBB', fontSize: '18px' }}>Select two funds above to start comparing</p>
            </div>
          )}

          {bothSelected && (
            <>
              {/* Comparison table */}
              <div className="rounded-xl border p-7 mb-8" style={{ background: '#122040', borderColor: '#1E3358' }}>
                {/* Header row */}
                <div className="grid grid-cols-3 gap-4 pb-4 border-b" style={{ borderColor: '#C9A84C33' }}>
                  <div style={{ color: '#8A9BBB', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Metric</div>
                  <div className="text-center font-semibold" style={{ color: '#C9A84C', fontSize: '16px' }}>{fund1.shortName}</div>
                  <div className="text-center font-semibold" style={{ color: '#E4C572', fontSize: '16px' }}>{fund2.shortName}</div>
                </div>

                <CompareRow label="AMC" val1={fund1.amc} val2={fund2.amc} />
                <CompareRow label="Type" val1={`${fund1.type} · ${fund1.subtype}`} val2={`${fund2.type} · ${fund2.subtype}`} />
                <CompareRow label="Status" val1={fund1.status.toUpperCase()} val2={fund2.status.toUpperCase()} />
                <CompareRow
                  label="Daily NAV"
                  val1={fund1.nav ? `$${fund1.nav.toFixed(2)}` : '—'}
                  val2={fund2.nav ? `$${fund2.nav.toFixed(2)}` : '—'}
                />
                <CompareRow label="Risk" val1={fund1.risk} val2={fund2.risk} />
                <CompareRow
                  label="Expense Ratio"
                  val1={fund1.expenseRatio ? `${fund1.expenseRatio}%` : '—'}
                  val2={fund2.expenseRatio ? `${fund2.expenseRatio}%` : '—'}
                  highlight={fund1.expenseRatio && fund2.expenseRatio ? (fund1.expenseRatio < fund2.expenseRatio ? 1 : fund2.expenseRatio < fund1.expenseRatio ? 2 : 0) : 0}
                />
                <CompareRow
                  label="AUM"
                  val1={fund1.aum ? `$${fund1.aum} Cr` : '—'}
                  val2={fund2.aum ? `$${fund2.aum} Cr` : '—'}
                />
                <CompareRow label="Benchmark" val1={fund1.benchmark || '—'} val2={fund2.benchmark || '—'} />
                <CompareRow label="Inception" val1={formatDate(fund1.inceptionDate)} val2={formatDate(fund2.inceptionDate)} />

                <div className="mt-6 mb-3 font-semibold" style={{ color: '#C9A84C', fontSize: '15px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Returns Comparison</div>
                <ReturnCompareRow label="1 Month" val1={fund1.returns['1M']} val2={fund2.returns['1M']} />
                <ReturnCompareRow label="3 Months" val1={fund1.returns['3M']} val2={fund2.returns['3M']} />
                <ReturnCompareRow label="6 Months" val1={fund1.returns['6M']} val2={fund2.returns['6M']} />
                <ReturnCompareRow label="1 Year" val1={fund1.returns['1Y']} val2={fund2.returns['1Y']} />
                <ReturnCompareRow label="Since Inception" val1={fund1.returns['SI']} val2={fund2.returns['SI']} />
              </div>

              {/* NAV overlay chart */}
              {chartData.length > 1 && (
                <div className="rounded-xl border p-7 mb-8" style={{ background: '#122040', borderColor: '#1E3358' }}>
                  <h2 className="font-semibold mb-6" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '24px' }}>
                    NAV History Overlay
                  </h2>
                  <ResponsiveContainer width="100%" height={320}>
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E3358" />
                      <XAxis dataKey="date" tick={{ fill: '#8A9BBB', fontSize: 13 }} axisLine={{ stroke: '#1E3358' }} tickLine={false} />
                      <YAxis tick={{ fill: '#8A9BBB', fontSize: 13 }} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} domain={['auto', 'auto']} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ color: '#8A9BBB', fontSize: '14px', paddingTop: '12px' }} />
                      <Line type="monotone" dataKey={fund1.shortName} stroke="#C9A84C" strokeWidth={2.5} dot={false} connectNulls />
                      <Line type="monotone" dataKey={fund2.shortName} stroke="#C8D5E8" strokeWidth={2.5} dot={false} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          )}

          {/* CTA */}
          <div className="mt-10">
            <ConsultCTA variant="inline" />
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