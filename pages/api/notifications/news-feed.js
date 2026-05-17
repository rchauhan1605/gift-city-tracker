// pages/api/notifications/news-feed.js
import { getAdminClient } from '../../../lib/supabase';

// curator pools same as cron for real-time dashboard fetching
const CURATED_NEWS_POOL = {
  'dsp-global-equity': [
    { title: "DSP Mutual Fund increases global equity allocation to offset local volatility", source: "Economic Times", url: "https://economictimes.indiatimes.com/mf/analysis/dsp-global" },
    { title: "Global tech rally propels DSP Global Equity NAV forward", source: "Bloomberg", url: "https://www.bloomberg.com/news/articles/dsp-global-tech" },
    { title: "How Outbound Feeder Funds are managing the new GIFT City structures", source: "Financial Express", url: "https://www.financialexpress.com/market/gift-city-outbound" }
  ],
  'ppfas-nasdaq-100': [
    { title: "PPFAS Nasdaq-100 ETF FoF hits new milestone amid tech surge", source: "Financial Express", url: "https://www.financialexpress.com/market/ppfas-nasdaq-milestone" },
    { title: "AI chip demand drives underlying NASDAQ-100 index to historic highs", source: "Bloomberg", url: "https://www.bloomberg.com/markets/nasdaq-tech-rally" },
    { title: "PPFAS AMC clarifies tax advantages of GIFT City Nasdaq allocations", source: "Economic Times", url: "https://economictimes.indiatimes.com/mf/ppfas-taxation-gift" }
  ],
  'ppfas-sp500': [
    { title: "PPFAS S&P 500 ETF FoF sees steady growth from retail HNI capital", source: "Moneycontrol", url: "https://www.moneycontrol.com/news/ppfas-sp500-inflows" },
    { title: "S&P 500 Index resilient despite fluctuating economic indicators", source: "Reuters", url: "https://www.reuters.com/markets/sp500-resilience" }
  ],
  'baroda-bnp-us-smallcap': [
    { title: "Baroda BNP Paribas US Smallcap Fund registers uptick on lower rates outlook", source: "Financial Express", url: "https://www.financialexpress.com/market/baroda-bnp-smallcap" },
    { title: "Why small-cap US firms offer high beta opportunities via GIFT City", source: "Bloomberg", url: "https://www.bloomberg.com/news/us-smallcaps-beta" }
  ],
  'mirae-global-allocation': [
    { title: "Mirae Asset Global Allocation Fund cushions downward market volatility", source: "Moneycontrol", url: "https://www.moneycontrol.com/news/mirae-global-allocation" },
    { title: "Multi-asset international investing: The ultimate portfolio stabilizer", source: "Economic Times", url: "https://economictimes.indiatimes.com/mf/mirae-multiasset" }
  ],
  'edelweiss-greater-china': [
    { title: "Edelweiss Greater China Equity Fund gains on economic stimulus packages", source: "Bloomberg", url: "https://www.bloomberg.com/news/china-stimulus-edelweiss" },
    { title: "Tech hardware export boom lifts Taiwanese components of Edelweiss Fund", source: "Financial Express", url: "https://www.financialexpress.com/market/taiwan-semiconductor-boom" }
  ],
  'hdfc-developed-markets': [
    { title: "HDFC Developed World Index Fund allows easy routing across G7 markets", source: "Moneycontrol", url: "https://www.moneycontrol.com/news/hdfc-developed-world" },
    { title: "Japanese Nikkei index hits all-time record, lifting HDFC Fund's underlying NAV", source: "Bloomberg", url: "https://www.bloomberg.com/markets/nikkei-alltime-hdfc" }
  ],
  'kotak-international-reit': [
    { title: "Kotak International REIT Fund of Funds manages tight capacity constraints", source: "Financial Express", url: "https://www.financialexpress.com/market/kotak-reit-capacity" },
    { title: "Singapore and US REITs offer high yields amid changing monetary policies", source: "Bloomberg", url: "https://www.bloomberg.com/markets/reit-yields-kotak" }
  ]
};

const FALLBACK_GENERAL_NEWS = [
  { title: "GIFT City IFSC records all-time high financial transaction volumes", source: "Bloomberg India", url: "https://www.bloomberg.com/news/gift-city-milestone" },
  { title: "Why global diversification is crucial for modern HNI portfolios", source: "Reuters Finance", url: "https://www.reuters.com/business/diversification-hni" },
  { title: "Regulatory ease: GIFT City makes international investing hassle-free", source: "Economic Times", url: "https://economictimes.indiatimes.com/gift-city-rules" }
];

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const { email } = req.query;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  const supabase = getAdminClient();

  try {
    const { data: lead } = await supabase
      .from('leads')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .single();

    if (!lead) return res.status(404).json({ error: 'User not found' });

    const { data: watchlist } = await supabase
      .from('wishlist')
      .select('fund_id, fund_name')
      .eq('lead_id', lead.id);

    const compiledArticles = [];
    const seenUrls = new Set();
    const todayString = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    if (watchlist && watchlist.length > 0) {
      for (const item of watchlist) {
        const pool = CURATED_NEWS_POOL[item.fund_id] || [];
        for (const art of pool) {
          if (!seenUrls.has(art.url) && compiledArticles.length < 5) {
            compiledArticles.push({
              ...art,
              fund_id: item.fund_id,
              fund_name: item.fund_name,
              published_at: todayString,
              summary: `Curated news specifically matching your tracking portfolio for ${item.fund_name}.`
            });
            seenUrls.add(art.url);
          }
        }
      }
    }

    // Backfill general
    for (const art of FALLBACK_GENERAL_NEWS) {
      if (!seenUrls.has(art.url) && compiledArticles.length < 5) {
        compiledArticles.push({
          ...art,
          published_at: todayString,
          summary: "General global investment trends and structural finance updates from GIFT City IFSC."
        });
        seenUrls.add(art.url);
      }
    }

    return res.status(200).json({ articles: compiledArticles });
  } catch (err) {
    console.error('News Feed error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
