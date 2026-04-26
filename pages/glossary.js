import Head from 'next/head'
import Link from 'next/link'
import Header from '../components/Header'
import ConsultCTA from '../components/ConsultCTA'

const GLOSSARY_TERMS = [
  {
    term: 'AUM (Assets Under Management)',
    definition: 'The total amount of money currently invested in a particular fund by all investors combined. A higher AUM generally indicates that the fund is popular and trusted by investors. For example, if a fund has an AUM of ₹400 crore, it means investors have collectively put ₹400 crore into that fund.',
    example: 'If a fund has AUM of $400 Cr, all investors combined have $400 crore in it.',
  },
  {
    term: 'Benchmark',
    definition: 'A standard index against which a fund\'s performance is compared. Think of it as the "par score" in cricket — it tells you whether the fund manager is doing well or not. If your fund earned 15% and the benchmark earned 12%, the fund manager added 3% extra value.',
    example: 'S&P 500 is the benchmark for most US equity funds. Nasdaq-100 for tech funds.',
  },
  {
    term: 'Expense Ratio',
    definition: 'The annual fee that a fund charges for managing your money, expressed as a percentage of your investment. This fee is automatically deducted from the fund\'s returns — you never see a separate charge. Lower expense ratios are generally better because they leave more returns in your pocket.',
    example: 'An expense ratio of 0.75% means you pay ₹7,500 per year for every ₹10 lakh invested.',
  },
  {
    term: 'Fund of Fund (FoF)',
    definition: 'A mutual fund that invests in other mutual funds instead of directly buying stocks or bonds. Many GIFT City funds are structured as Fund of Funds — they invest in an international fund which then buys the actual stocks. This is how Indian investors get access to global markets.',
    example: 'PPFAS Nasdaq-100 FoF invests in an international Nasdaq-100 ETF.',
  },
  {
    term: 'GIFT City',
    definition: 'Gujarat International Finance Tec-City (GIFT City) is India\'s first and only International Financial Services Centre (IFSC), located in Gandhinagar, Gujarat. It operates like a foreign financial hub on Indian soil. Funds registered here are denominated in USD and are regulated by IFSCA instead of SEBI.',
    example: 'Think of GIFT City as India\'s version of Singapore or Dubai\'s financial districts.',
  },
  {
    term: 'IFSCA',
    definition: 'International Financial Services Centres Authority — the regulatory body that governs all financial activities in GIFT City. It was established in 2020 and combines the roles of SEBI, RBI, IRDAI, and PFRDA specifically for GIFT City operations.',
    example: 'IFSCA is to GIFT City what SEBI is to Indian stock markets.',
  },
  {
    term: 'ISIN',
    definition: 'International Securities Identification Number — a 12-character alphanumeric code that uniquely identifies a specific security (like a fund or stock) worldwide. You may need this number when investing through your bank or broker.',
    example: 'INF740KA1RO8 is the ISIN for DSP Global Equity Fund of Fund.',
  },
  {
    term: 'LRS (Liberalised Remittance Scheme)',
    definition: 'An RBI scheme that allows Indian residents to send up to $250,000 (approximately ₹2 crore) per financial year abroad for investment, education, travel, etc. GIFT City funds are special because they bypass this LRS limit — you can invest any amount through GIFT City without using your LRS quota.',
    example: 'If you\'ve already used your $250K LRS limit, you can still invest in GIFT City funds.',
  },
  {
    term: 'NAV (Net Asset Value)',
    definition: 'The price of one unit of a mutual fund. NAV is calculated at the end of each business day by dividing the total value of all the fund\'s assets minus liabilities by the total number of units outstanding. When the NAV goes up, your investment value goes up.',
    example: 'If NAV is $12.50 and you own 100 units, your investment is worth $1,250.',
  },
  {
    term: 'NFO (New Fund Offer)',
    definition: 'The first time a new mutual fund is offered to investors for subscription, similar to an IPO (Initial Public Offering) for stocks. During an NFO, you can buy units at the initial offer price (usually $10 or ₹10). After the NFO period closes, the fund opens for regular purchase at the prevailing NAV.',
    example: 'HDFC Developed Markets Fund launched as an NFO at $10 per unit.',
  },
  {
    term: 'Outbound Fund',
    definition: 'A mutual fund registered in GIFT City that invests in international markets outside India. "Outbound" means the money flows from India to global markets. These are denominated in USD and allow Indian investors to access global equities, bonds, and real estate.',
    example: 'PPFAS S&P 500 FoF is an outbound fund that invests in the US stock market.',
  },
  {
    term: 'Rebalancing',
    definition: 'The process of readjusting the weightings of assets in a fund\'s portfolio. Fund managers periodically rebalance to maintain the desired asset allocation and risk level. For passive funds tracking an index, rebalancing happens when the index composition changes.',
    example: 'When a stock is added or removed from the S&P 500, all S&P 500 funds rebalance.',
  },
  {
    term: 'Returns (1M, 3M, 6M, 1Y, SI)',
    definition: 'The percentage gain or loss on your investment over specific time periods. 1M = 1 month, 3M = 3 months, 6M = 6 months, 1Y = 1 year, SI = Since Inception (from the day the fund launched). Positive returns (shown in green) mean the fund gained value. Negative returns (shown in red) mean it lost value.',
    example: 'A 1Y return of +18.4% means ₹10 lakh invested a year ago is now worth ₹11.84 lakh.',
  },
  {
    term: 'Risk Level',
    definition: 'An indicator of how much a fund\'s value can fluctuate. Higher risk means bigger potential gains but also bigger potential losses. Risk levels typically range from Low (stable, small changes) to Very High (volatile, large swings). Your risk tolerance depends on your age, goals, and how long you plan to stay invested.',
    example: 'A Nasdaq-100 fund is "Very High" risk because tech stocks are volatile.',
  },
]

export async function getStaticProps() {
  return { props: {}, revalidate: 86400 }
}

export default function GlossaryPage() {
  const title = 'GIFT City Investment Glossary — Terms Explained Simply | Thefynprint'
  const description = 'Plain English explanations of GIFT City investment terms: NAV, AUM, NFO, LRS, IFSCA, Expense Ratio, and more. Written for first-time GIFT City investors.'

  const schemaGlossary = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    "name": "GIFT City Investment Glossary",
    "description": description,
    "hasDefinedTerm": GLOSSARY_TERMS.map(t => ({
      "@type": "DefinedTerm",
      "name": t.term,
      "description": t.definition,
    }))
  }

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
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
          <h1 className="font-semibold mb-3" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '36px', lineHeight: 1.2 }}>
            GIFT City Investment Glossary
          </h1>
          <p className="mb-8" style={{ color: '#8A9BBB', fontSize: '17px', lineHeight: 1.75 }}>
            New to GIFT City investing? Here&apos;s every term you&apos;ll encounter, explained in plain English. No jargon, no finance degree needed.
          </p>

          {/* Quick nav */}
          <div className="rounded-xl border p-6 mb-10" style={{ background: '#122040', borderColor: '#1E3358' }}>
            <div className="font-medium mb-3" style={{ color: '#C9A84C', fontSize: '15px' }}>Jump to a term:</div>
            <div className="flex flex-wrap gap-2">
              {GLOSSARY_TERMS.map(t => {
                const anchor = t.term.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '')
                return (
                  <a
                    key={t.term}
                    href={`#${anchor}`}
                    className="rounded-lg border transition-colors hover:border-gold-500"
                    style={{ background: '#0B1628', borderColor: '#1E3358', color: '#8A9BBB', fontSize: '14px', padding: '8px 14px', display: 'inline-flex', alignItems: 'center', minHeight: '40px' }}
                  >
                    {t.term.split('(')[0].trim()}
                  </a>
                )
              })}
            </div>
          </div>

          {/* Terms */}
          <div className="space-y-6">
            {GLOSSARY_TERMS.map(t => {
              const anchor = t.term.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '')
              return (
                <div
                  key={t.term}
                  id={anchor}
                  className="glossary-term rounded-xl border p-7"
                  style={{ background: '#122040', borderColor: '#1E3358' }}
                >
                  <h2 className="font-semibold mb-3" style={{ fontFamily: 'Cormorant Garamond', color: '#F0EDE6', fontSize: '24px' }}>
                    {t.term}
                  </h2>
                  <p className="mb-4" style={{ color: '#8A9BBB', fontSize: '17px', lineHeight: 1.75 }}>
                    {t.definition}
                  </p>
                  {t.example && (
                    <div className="rounded-lg px-5 py-3" style={{ background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.15)' }}>
                      <span className="font-medium" style={{ color: '#E4C572', fontSize: '14px' }}>Example: </span>
                      <span style={{ color: '#8A9BBB', fontSize: '15px' }}>{t.example}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* CTA */}
          <div className="mt-12">
            <ConsultCTA variant="inline" />
          </div>

          {/* Back link */}
          <div className="mt-8 text-center">
            <Link href="/" className="font-medium transition-colors hover:opacity-80" style={{ color: '#C9A84C', fontSize: '16px' }}>
              ← Back to Fund Tracker
            </Link>
          </div>
        </main>

        <footer className="border-t py-8 px-6 text-center mt-10" style={{ borderColor: '#1E3358', color: '#8A9BBB', fontSize: '15px' }}>
          <p>© 2025 Thefynprint · <a href="https://thefynprint.com" style={{ color: '#C9A84C' }}>thefynprint.com</a></p>
        </footer>
      </div>
    </>
  )
}