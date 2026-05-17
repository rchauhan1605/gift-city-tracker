import Head from 'next/head'
import Link from 'next/link'
import { useState, useMemo } from 'react'
import Header from '../components/Header'
import ConsultCTA from '../components/ConsultCTA'

// Exact 14 terms as specified in the product brief
const GLOSSARY_TERMS = [
  {
    term: 'NAV (Net Asset Value)',
    shortTerm: 'NAV',
    definition:
      'The price of one unit of a fund. Like a share price but for mutual funds. Updated daily for open-ended retail funds.',
    example: 'If NAV is $12.50 and you own 100 units, your investment is worth $1,250.',
  },
  {
    term: 'NFO (New Fund Offer)',
    shortTerm: 'NFO',
    definition:
      'When a fund launches for the first time and accepts investments at face value (usually $10). Like an IPO but for mutual funds.',
    example: 'HDFC Developed Markets Fund launched as an NFO at $10 per unit.',
  },
  {
    term: 'AUM (Assets Under Management)',
    shortTerm: 'AUM',
    definition:
      'Total money invested in a fund by all investors combined. Larger AUM generally means more investor confidence.',
    example: 'A fund with AUM of $800 Cr means all investors together have put $800 crore into it.',
  },
  {
    term: 'ISIN',
    shortTerm: 'ISIN',
    definition:
      'A unique 12-character code that identifies a specific fund globally. Starts with INF for Indian funds.',
    example: 'INF740KA1RO8 is the ISIN for DSP Global Equity Fund.',
  },
  {
    term: 'IFSCA',
    shortTerm: 'IFSCA',
    definition:
      'International Financial Services Centres Authority. The regulator for all GIFT City funds. Established by an Act of Parliament in 2019.',
    example: 'IFSCA is to GIFT City what SEBI is to the Bombay Stock Exchange.',
  },
  {
    term: 'GIFT City',
    shortTerm: 'GIFT City',
    definition:
      'Gujarat International Finance Tec-City. India\'s first International Financial Services Centre, located in Gandhinagar, Gujarat.',
    example: 'Think of GIFT City as India\'s version of Singapore or Dubai\'s financial districts.',
  },
  {
    term: 'LRS (Liberalised Remittance Scheme)',
    shortTerm: 'LRS',
    definition:
      'RBI allows resident Indian individuals to remit up to $250,000 USD overseas per financial year. GIFT City outbound funds permit allocation beyond this standard individual cap under optimized structures.',
    example: 'If you have already exhausted your individual $250,000 LRS limit for the financial year, you can still access foreign markets tax-efficiently via GIFT City IFSC funds.',
  },
  {
    term: 'Expense Ratio',
    shortTerm: 'Expense Ratio',
    definition:
      'Annual fee charged by the fund manager as a percentage of your investment. 0.5% means ₹500 per year on ₹1 lakh invested.',
    example: 'A 0.75% expense ratio on ₹10 lakh investment = ₹7,500 deducted annually.',
  },
  {
    term: 'FME (Fund Management Entity)',
    shortTerm: 'FME',
    definition:
      'The company that manages the fund and makes investment decisions. Like a fund house (DSP, PPFAS, HDFC etc).',
    example: 'DSP Investment Managers is the FME for DSP Global Equity Fund.',
  },
  {
    term: 'Benchmark',
    shortTerm: 'Benchmark',
    definition:
      'The index the fund tries to beat. For example PPFAS Nasdaq tracks the Nasdaq-100 index.',
    example: 'S&P 500 is the benchmark for most US equity funds.',
  },
  {
    term: 'Open-ended Fund',
    shortTerm: 'Open-ended',
    definition:
      'You can invest or withdraw anytime. NAV is declared daily.',
    example: 'Most GIFT City outbound funds are open-ended — you can invest or redeem any business day.',
  },
  {
    term: 'Closed-ended Fund',
    shortTerm: 'Closed-ended',
    definition:
      'Fixed investment period. Cannot withdraw until maturity.',
    example: 'A 3-year closed-ended fund locks in your money until the end of the 3-year term.',
  },
  {
    term: 'Retail Scheme',
    shortTerm: 'Retail Scheme',
    definition:
      'Fund open to all investors with no mandatory minimum as per IFSCA regulations.',
    example: 'Most funds on this tracker are retail schemes available to any resident Indian.',
  },
  {
    term: 'Restricted Scheme',
    shortTerm: 'Restricted',
    definition:
      'Fund for sophisticated investors only. Minimum investment USD 1,50,000.',
    example: 'A hedge fund in GIFT City may be a restricted scheme requiring USD 1.5 lakh minimum.',
  },
]

export async function getStaticProps() {
  return { props: {}, revalidate: 86400 }
}

export default function GlossaryPage() {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    if (!search.trim()) return GLOSSARY_TERMS
    const q = search.toLowerCase()
    return GLOSSARY_TERMS.filter(
      t =>
        t.term.toLowerCase().includes(q) ||
        t.definition.toLowerCase().includes(q) ||
        t.example?.toLowerCase().includes(q)
    )
  }, [search])

  const title = 'GIFT City Investment Glossary — Terms Explained Simply | Thefynprint'
  const description =
    'Plain English explanations of GIFT City investment terms: NAV, AUM, NFO, LRS, IFSCA, Expense Ratio, and more. Written for first-time GIFT City investors.'

  const schemaGlossary = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    name: 'GIFT City Investment Glossary',
    description,
    hasDefinedTerm: GLOSSARY_TERMS.map(t => ({
      '@type': 'DefinedTerm',
      name: t.term,
      description: t.definition,
    })),
  }

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://gift-city-tracker.vercel.app/glossary" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGlossary) }}
        />
      </Head>

      <div style={{ background: '#060E1F', minHeight: '100vh' }}>
        <Header />

        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <div className="gold-line"></div>
          <h1
            className="font-semibold mb-3"
            style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '36px', lineHeight: 1.2 }}
          >
            GIFT City Investment Glossary
          </h1>
          <p className="mb-8" style={{ color: '#8A9BBB', fontSize: '17px', lineHeight: 1.75 }}>
            New to GIFT City investing? Here&apos;s every term you&apos;ll encounter, explained in plain
            English. No jargon, no finance degree needed.
          </p>

          {/* Live search box */}
          <div className="mb-8">
            <div className="relative">
              <span
                style={{
                  position: 'absolute',
                  left: '16px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#8A9BBB',
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A9BBB" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </span>
              <input
                id="glossary-search"
                type="text"
                placeholder="Search terms… (e.g. NAV, AUM, LRS)"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="filter-input"
                style={{ paddingLeft: '48px', fontSize: '16px', minHeight: '52px' }}
                autoComplete="off"
              />
            </div>
            {search && (
              <p style={{ color: '#8A9BBB', fontSize: '14px', marginTop: '8px' }}>
                {filtered.length} term{filtered.length !== 1 ? 's' : ''} found
              </p>
            )}
          </div>

          {/* Quick jump nav — only when not searching */}
          {!search && (
            <div className="rounded-xl border p-6 mb-10" style={{ background: '#122040', borderColor: '#1E3358' }}>
              <div className="font-medium mb-3" style={{ color: '#C9A84C', fontSize: '15px' }}>
                Jump to a term:
              </div>
              <div className="flex flex-wrap gap-2">
                {GLOSSARY_TERMS.map(t => {
                  const anchor = t.term.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '')
                  return (
                    <a
                      key={t.term}
                      href={`#${anchor}`}
                      style={{
                        background: '#0B1628',
                        borderColor: '#1E3358',
                        border: '1px solid #1E3358',
                        color: '#8A9BBB',
                        fontSize: '14px',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        minHeight: '40px',
                        textDecoration: 'none',
                        transition: 'border-color 0.2s, color 0.2s',
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = '#C9A84C'
                        e.currentTarget.style.color = '#F0EDE6'
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = '#1E3358'
                        e.currentTarget.style.color = '#8A9BBB'
                      }}
                    >
                      {t.shortTerm}
                    </a>
                  )
                })}
              </div>
            </div>
          )}

          {/* Terms list */}
          {filtered.length === 0 ? (
            <div
              className="text-center py-16 rounded-xl border"
              style={{ background: '#122040', borderColor: '#1E3358', color: '#8A9BBB', fontSize: '17px' }}
            >
              <div className="w-12 h-12 rounded-full bg-[#0B1628] flex items-center justify-center mx-auto mb-4 border border-[#1E3358]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A9BBB" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
              </div>
              No terms match &ldquo;{search}&rdquo;. Try a shorter keyword.
            </div>
          ) : (
            <div className="space-y-5">
              {filtered.map(t => {
                const anchor = t.term.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '')
                return (
                  <div
                    key={t.term}
                    id={anchor}
                    className="glossary-term rounded-xl border p-7"
                    style={{ background: '#122040', borderColor: '#1E3358' }}
                  >
                    {/* Gold term name */}
                    <div
                      className="font-semibold mb-2"
                      style={{ color: '#C9A84C', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.08em' }}
                    >
                      {t.shortTerm}
                    </div>
                    <h2
                      className="font-semibold mb-3"
                      style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '24px' }}
                    >
                      {t.term}
                    </h2>
                    {/* White definition */}
                    <p className="mb-4" style={{ color: '#C8D5E8', fontSize: '17px', lineHeight: 1.75 }}>
                      {t.definition}
                    </p>
                    {t.example && (
                      <div
                        className="rounded-lg px-5 py-3"
                        style={{ background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.15)' }}
                      >
                        <span className="font-medium" style={{ color: '#E4C572', fontSize: '14px' }}>
                          Example:{' '}
                        </span>
                        <span style={{ color: '#8A9BBB', fontSize: '15px' }}>{t.example}</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* CTA */}
          <div className="mt-12">
            <ConsultCTA variant="inline" />
          </div>

          {/* Back link */}
          <div className="mt-8 text-center">
            <Link
              href="/"
              className="font-medium transition-colors hover:opacity-80"
              style={{ color: '#C9A84C', fontSize: '16px' }}
            >
              ← Back to Fund Tracker
            </Link>
          </div>
        </main>

        <footer
          className="border-t py-8 px-6 text-center mt-10"
          style={{ borderColor: '#1E3358', color: '#8A9BBB', fontSize: '15px' }}
        >
          <p>
            © 2025 Thefynprint ·{' '}
            <a href="https://thefynprint.com" style={{ color: '#C9A84C' }}>
              thefynprint.com
            </a>
          </p>
        </footer>
      </div>
    </>
  )
}