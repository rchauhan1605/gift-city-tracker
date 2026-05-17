import Head from 'next/head'
import { useState, useMemo, useEffect } from 'react'
import useSWR, { mutate } from 'swr'
import { fetcher } from '../lib/fetcher'
import Header from '../components/Header'
import FundCard from '../components/FundCard'
import FilterBar from '../components/FilterBar'
import ConsultCTA from '../components/ConsultCTA'
import { supabase } from '../lib/supabase'
import { mapFundData } from '../lib/dataMapper'

// ─── SSG: Pre-render at build time for SEO ────────────────────────────
export async function getStaticProps() {
  const { data: rawFunds, error } = await supabase
    .from('funds')
    .select('*')
    .eq('is_active', true)
    .order('name');

  if (error) {
    console.error('Error fetching funds:', error);
  }

  const allFunds = (rawFunds || []).map(mapFundData);

  return {
    props: {
      allFunds,
      buildTime: new Date().toISOString(),
    },
    revalidate: 30, // ISR: rebuild every 30 seconds as fallback
  }
}

export default function Home({ allFunds: initialFunds }) {
  const { data } = useSWR('/api/funds', fetcher, {
    fallbackData: { funds: initialFunds },
    refreshInterval: 5000,        // poll every 5 seconds as backup
    revalidateOnFocus: true,      // refetch when user switches back to tab
    revalidateOnReconnect: true,  // refetch when internet reconnects
  });

  const fundData = data?.funds || initialFunds;

  useEffect(() => {
    const channel = supabase
      .channel('funds-realtime')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'funds' },
        () => {
          // immediately tell SWR to refetch
          mutate('/api/funds');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const [filters, setFilters] = useState({
    status: 'all',
    type: 'All Types',
    risk: 'All Risk Levels',
    amc: 'All AMCs',
    sort: 'default',
    search: '',
  })

  // Counts for filter badges
  const counts = useMemo(() => ({
    all: fundData.length,
    open: fundData.filter(f => f.status === 'open').length,
    nfo: fundData.filter(f => f.status === 'nfo').length,
    closed: fundData.filter(f => f.status === 'closed').length,
  }), [fundData])

  // NFO funds
  const nfoFunds = useMemo(() => fundData.filter(f => f.status === 'nfo'), [fundData])

  // Apply filters
  const filteredFunds = useMemo(() => {
    let result = [...fundData]

    if (filters.status !== 'all') {
      result = result.filter(f => f.status === filters.status)
    }
    if (filters.type !== 'All Types') {
      result = result.filter(f => f.type === filters.type)
    }
    if (filters.risk !== 'All Risk Levels') {
      result = result.filter(f => f.risk === filters.risk)
    }
    if (filters.amc !== 'All AMCs') {
      result = result.filter(f => f.amc === filters.amc)
    }
    if (filters.search) {
      const q = filters.search.toLowerCase()
      result = result.filter(f =>
        f.name.toLowerCase().includes(q) ||
        f.amc.toLowerCase().includes(q) ||
        f.subtype.toLowerCase().includes(q) ||
        (f.isin && f.isin.toLowerCase().includes(q))
      )
    }

    // Sort
    if (filters.sort === '1Y_high') {
      result.sort((a, b) => (b.returns['1Y'] || -999) - (a.returns['1Y'] || -999))
    } else if (filters.sort === '1Y_low') {
      result.sort((a, b) => (a.returns['1Y'] || 999) - (b.returns['1Y'] || 999))
    } else if (filters.sort === 'nav_high') {
      result.sort((a, b) => (b.nav || 0) - (a.nav || 0))
    } else if (filters.sort === 'aum_high') {
      result.sort((a, b) => (b.aum || 0) - (a.aum || 0))
    }

    return result
  }, [filters, fundData])

  // SEO
  const title = 'GIFT City Outbound Fund Tracker 2025 | Live NAV, Returns & Performance | Thefynprint'
  const description = 'Track all GIFT City outbound funds with live NAV, 1Y returns, and AUM. The definitive tracker for HNI investors to compare DSP, PPFAS, and other IFSCA funds.'

  // Schema.org structured data — ItemList + FAQPage
  const schemaItemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "GIFT City Outbound Funds",
    "description": "Complete list of GIFT City IFSCA outbound mutual funds with live NAV and returns",
    "numberOfItems": fundData.length,
    "itemListElement": fundData.map((f, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "name": f.name,
      "url": `https://gift-city-tracker.vercel.app/fund/${f.id}`
    }))
  }

  const faqData = [
    {
      q: 'Who can invest in GIFT City outbound funds?',
      a: 'Any Indian resident individual, NRI, or HUF with a minimum of ₹5 lakh (varies by fund) can invest. You need a GIFT City bank account or can invest through participating distributors.'
    },
    {
      q: 'Are GIFT City funds better than direct LRS investments?',
      a: 'Yes. GIFT City funds allow sophisticated resident individuals and HUFs to optimize global outbound allocations under IFSCA regulations without exhausting their standard $250,000 annual LRS limit. They also offer institutional management and seamless domestic onboarding.'
    },
    {
      q: 'How are GIFT City fund returns taxed?',
      a: 'Currently taxed similar to debt mutual funds — at your income tax slab rate with indexation benefits for long-term holdings. Consult a tax advisor for your specific situation.'
    },
    {
      q: 'How often is the NAV updated on this tracker?',
      a: 'NAV is fetched from AMFI automatically every weekday evening after market close. NAV dates are shown on each fund card.'
    },
    {
      q: 'What is the minimum investment for GIFT City funds?',
      a: 'Most GIFT City outbound funds require a minimum investment of ₹5,00,000 (₹5 lakh). Some NFOs may have different minimums — check the specific fund details for exact amounts.'
    },
    {
      q: 'How do I open a GIFT City bank account?',
      a: 'You can open an IFSC banking unit account with banks like HDFC, Kotak, or ICICI operating in GIFT City. Many fund distributors also help you through the process. Our free consultation can guide you step by step.'
    },
  ]

  const schemaFAQ = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqData.map(faq => ({
      "@type": "Question",
      "name": faq.q,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.a
      }
    }))
  }

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="keywords" content="GIFT City funds, outbound funds, GIFT City NAV, GIFT City investment, PPFAS Nasdaq GIFT City, DSP global fund, GIFT City tracker, IFSCA funds, GIFT City returns, NFO GIFT City" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://gift-city-tracker.vercel.app" />
        <link rel="canonical" href="https://gift-city-tracker.vercel.app" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaItemList) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaFAQ) }}
        />
      </Head>

      <div style={{ background: '#060E1F', minHeight: '100vh' }}>
        <Header />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">

          {/* ── Hero Section ──────────────────────────────────────── */}
          <section className="mb-10">
            <div className="gold-line"></div>
            <h1 className="font-semibold mb-4" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '40px', lineHeight: 1.2 }}>
              GIFT City Outbound Funds
            </h1>
            <p className="max-w-2xl" style={{ color: '#8A9BBB', fontSize: '18px', lineHeight: 1.75 }}>
              India's only dedicated tracker for GIFT City IFSC outbound funds — live NAV, 1-year performance, and 4× daily portfolio intelligence for HNI investors beyond the LRS cap.
            </p>

            {/* Stats row */}
            <div className="flex flex-wrap gap-4 sm:gap-6 mt-8">
              {[
                { label: 'Total Funds Tracked', value: fundData.length },
                { label: 'Open for Investment', value: counts.open },
                { label: 'Active NFOs', value: counts.nfo },
                { label: 'Min Investment', value: '₹5 Lakh' },
              ].map(s => (
                <div key={s.label} className="rounded-xl px-5 py-4 border flex-1" style={{ background: '#122040', borderColor: '#1E3358' }}>
                  <div className="mb-1" style={{ color: '#8A9BBB', fontSize: '14px' }}>{s.label}</div>
                  <div className="font-semibold" style={{ color: '#C9A84C', fontFamily: 'Cormorant Garamond', fontSize: '28px' }}>{s.value}</div>
                </div>
              ))}
            </div>
          </section>

          {/* ── NFO Alert Banner ──────────────────────────────────── */}
          {nfoFunds.length > 0 && (
            <div className="nfo-banner rounded-xl p-6 mb-8">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center bg-[#C5A059]/10 border" style={{ borderColor: 'rgba(197,160,89,0.3)', flexShrink: 0 }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C5A059" strokeWidth="2">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>
                    </svg>
                  </div>
                  <div>
                    <div className="font-semibold" style={{ color: '#E4C572', fontSize: '18px' }}>
                      New Fund Offer — Active Subscription
                    </div>
                    <div style={{ color: '#8A9BBB', fontSize: '16px' }}>
                      {nfoFunds.map(f => f.shortName).join(' · ')} — Currently open for allocation
                    </div>
                  </div>
                </div>
                <a
                  href="#nfo-section"
                  className="shrink-0 font-semibold rounded-lg"
                  style={{ background: 'rgba(201,168,76,0.2)', color: '#E4C572', padding: '12px 24px', fontSize: '15px', minHeight: '48px', display: 'inline-flex', alignItems: 'center' }}
                >
                  View NFOs →
                </a>
              </div>
            </div>
          )}

          {/* ── Filter Bar ────────────────────────────────────────── */}
          <FilterBar filters={filters} onChange={setFilters} counts={counts} />

          {/* ── NFO Section ───────────────────────────────────────── */}
          {filters.status === 'all' && nfoFunds.length > 0 && (
            <section id="nfo-section" className="mb-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="gold-line"></div>
                <h2 className="font-semibold flex items-center gap-2" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '28px' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C5A059" strokeWidth="2">
                    <polygon points="12 2 2 22 22 22"/>
                  </svg>
                  New Fund Offers (NFO)
                </h2>
                <span className="badge-nfo rounded-full" style={{ fontSize: '13px', padding: '4px 12px' }}>Act before closing date</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6" style={{ alignItems: 'stretch' }}>
                {nfoFunds.map(fund => <FundCard key={fund.id} fund={fund} />)}
              </div>
            </section>
          )}

          {/* ── Main Fund Grid ────────────────────────────────────── */}
          <section>
            {filters.status === 'all' && (
              <div className="flex items-center gap-3 mb-6">
                <div className="gold-line"></div>
                <h2 className="font-semibold" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '28px' }}>
                  All Funds
                </h2>
              </div>
            )}

            {filteredFunds.length === 0 ? (
              <div className="text-center py-16" style={{ color: '#8A9BBB' }}>
                <div className="w-12 h-12 rounded-full bg-[#122040] flex items-center justify-center mx-auto mb-4 border border-[#1E3358]">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A9BBB" strokeWidth="2">
                    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                </div>
                <p style={{ fontSize: '18px' }}>No funds match your filters. Try adjusting your search.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6" style={{ alignItems: 'stretch' }}>
                {filteredFunds
                  .filter(f => filters.status === 'all' ? f.status !== 'nfo' : true)
                  .map(fund => <FundCard key={fund.id} fund={fund} />)}
              </div>
            )}
          </section>

          {/* ── Mid-page CTA ──────────────────────────────────────── */}
          <div className="mt-14 mb-14">
            <ConsultCTA variant="banner" />
          </div>

          {/* ── SEO Content — explains GIFT City ──────────────────── */}
          <section className="mb-14">
            <div className="rounded-xl p-8 sm:p-10 border" style={{ background: '#122040', borderColor: '#1E3358' }}>
              <h2 className="font-semibold mb-5" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '28px' }}>
                What are GIFT City Outbound Funds?
              </h2>
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <p style={{ color: '#8A9BBB', fontSize: '17px', lineHeight: 1.65 }}>
                    GIFT City (Gujarat International Finance Tec-City) is India&apos;s first International Financial Services Centre (IFSC).
                    Outbound funds are USD-denominated mutual funds that allow Indian investors to invest globally —
                    without exhausting their individual $250,000 annual LRS limit.
                  </p>
                  <p className="mt-4" style={{ color: '#8A9BBB', fontSize: '17px', lineHeight: 1.65 }}>
                    These funds are regulated by IFSCA and offer access to global markets including the US S&amp;P 500,
                    Nasdaq-100, global REITs, China, and other emerging markets.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold mb-4" style={{ color: '#F0EDE6', fontSize: '20px' }}>Key Benefits</h3>
                  <ul className="space-y-3">
                    {[
                      'LRS Optimization — invest beyond the standard $250k cap',
                      'USD denominated — protect against rupee depreciation',
                      'Access US, China, Europe, and global markets',
                      'Minimum investment: ₹5 lakh (₹5,00,000)',
                      'IFSCA regulated — safe and compliant',
                      'Tax treatment: Similar to debt funds',
                    ].map(b => (
                      <li key={b} className="flex gap-3" style={{ color: '#8A9BBB', fontSize: '16px' }}>
                        <span style={{ color: '#C9A84C', flexShrink: 0 }}>✓</span> {b}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* ── FAQ — SEO long-tail ───────────────────────────────── */}
          <section className="mb-14">
            <div className="gold-line"></div>
            <h2 className="font-semibold mb-6" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '28px' }}>
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {faqData.map(faq => (
                <details key={faq.q} className="rounded-xl border group" style={{ background: '#122040', borderColor: '#1E3358' }}>
                  <summary className="px-6 py-5 cursor-pointer font-medium flex justify-between items-center gap-4" style={{ color: '#F0EDE6', fontSize: '17px' }}>
                    {faq.q}
                    <span className="group-open:rotate-180 transition-transform shrink-0" style={{ color: '#C9A84C', fontSize: '18px' }}>▾</span>
                  </summary>
                  <div className="px-6 pb-6" style={{ color: '#8A9BBB', fontSize: '16px', lineHeight: 1.75 }}>{faq.a}</div>
                </details>
              ))}
            </div>
          </section>

        </main>

        {/* ── Footer ──────────────────────────────────────────────── */}
        <footer className="border-t py-8 px-6 text-center" style={{ borderColor: '#1E3358', color: '#8A9BBB', fontSize: '15px' }}>
          <p>NAV data sourced from AMFI. Returns are indicative and past performance does not guarantee future results.</p>
          <p className="mt-2">© 2025 Thefynprint · <a href="https://thefynprint.com" style={{ color: '#C9A84C' }}>thefynprint.com</a></p>
        </footer>
      </div>
    </>
  )
}