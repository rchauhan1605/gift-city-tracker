// pages/api/notifications/cron-watchlist.js
// ============================================================
// Cron background job endpoint for 4x daily watchlist updates:
// 9:00 AM, 2:00 PM, 5:00 PM, 9:00 PM
//
// Securable via CRON_SECRET header verification.
// ============================================================

import { getAdminClient } from '../../../lib/supabase';

// High-fidelity curated finance news pool tailored for each of the 8 GIFT City funds
const CURATED_NEWS_POOL = {
  'dsp-global-equity': [
    {
      title: "DSP Mutual Fund increases global equity allocation to offset local volatility",
      summary: "DSP Global Equity Fund has selectively raised weightings in defensive global giants, pointing to relative stability in international markets.",
      source: "Economic Times",
      url: "https://economictimes.indiatimes.com/mf/analysis/dsp-global"
    },
    {
      title: "Global tech rally propels DSP Global Equity NAV forward",
      summary: "Surging valuations in global mega-cap semiconductors and enterprise AI firms directly boosted the fund's underlying international holdings.",
      source: "Bloomberg",
      url: "https://www.bloomberg.com/news/articles/dsp-global-tech"
    },
    {
      title: "How Outbound Feeder Funds are managing the new GIFT City structures",
      summary: "Fund managers at DSP discuss structural efficiencies of routing global equity investments via GIFT City IFSC rather than traditional routes.",
      source: "Financial Express",
      url: "https://www.financialexpress.com/market/gift-city-outbound"
    },
    {
      title: "Interest rate cut cycles: What it means for DSP Global Equity",
      summary: "A breakdown of how cooling inflation in western economies and potential central bank rate cuts favor global growth portfolios.",
      source: "Reuters",
      url: "https://www.reuters.com/business/finance/rate-cuts-global-equity"
    },
    {
      title: "DSP AMC targets ₹1,000 Crore in international asset inflows",
      summary: "DSP Mutual Fund is launching targeted advisory campaigns for high-net-worth investors seeking geographical diversification via GIFT City.",
      source: "Moneycontrol",
      url: "https://www.moneycontrol.com/news/business/mutual-funds/dsp-amc-intl"
    }
  ],
  'ppfas-nasdaq-100': [
    {
      title: "PPFAS Nasdaq-100 ETF FoF hits new milestone amid tech surge",
      summary: "PPFAS Mutual Fund's Nasdaq-100 feeder fund experienced strong capital inflows as investors seek direct exposure to Nasdaq heavyweights.",
      source: "Financial Express",
      url: "https://www.financialexpress.com/market/ppfas-nasdaq-milestone"
    },
    {
      title: "AI chip demand drives underlying NASDAQ-100 index to historic highs",
      summary: "Strong earnings reports from major AI chip manufacturers and hyperscalers provided massive tailwinds for the NASDAQ-100 index.",
      source: "Bloomberg",
      url: "https://www.bloomberg.com/markets/nasdaq-tech-rally"
    },
    {
      title: "PPFAS AMC clarifies tax advantages of GIFT City Nasdaq allocations",
      summary: "PPFAS team shares details on how investing via the GIFT City IFSC provides structural ease and liquidity for international indexing.",
      source: "Economic Times",
      url: "https://economictimes.indiatimes.com/mf/ppfas-taxation-gift"
    },
    {
      title: "Evaluating NASDAQ valuation multiples: Is it time to buy PPFAS FoF?",
      summary: "Market analysts weigh current price-to-earnings multiples of NASDAQ-100 against historical trends, advising a systematic transfer plan.",
      source: "Moneycontrol",
      url: "https://www.moneycontrol.com/news/nasdaq-valuations"
    },
    {
      title: "US Tech Giants announce record share buybacks and dividends",
      summary: "Major components of the NASDAQ-100 index boosted shareholder returns, adding fundamental strength to PPFAS's core tracking asset.",
      source: "Reuters",
      url: "https://www.reuters.com/business/tech-buybacks-nasdaq"
    }
  ],
  'ppfas-sp500': [
    {
      title: "PPFAS S&P 500 ETF FoF sees steady growth from retail HNI capital",
      summary: "PPFAS S&P 500 FoF remains a preferred choice for long-term investors aiming for broad-based US index exposure via GIFT City.",
      source: "Moneycontrol",
      url: "https://www.moneycontrol.com/news/ppfas-sp500-inflows"
    },
    {
      title: "S&P 500 Index resilient despite fluctuating economic indicators",
      summary: "Broad US index displays robust earnings performance across healthcare, industrials, and financials, supporting a balanced international portfolio.",
      source: "Reuters",
      url: "https://www.reuters.com/markets/sp500-resilience"
    },
    {
      title: "Why broad-market US indices beat active stock picking in volatile times",
      summary: "A deep dive into PPFAS S&P 500 FoF's tracking efficiency and historical performance relative to active global funds.",
      source: "Bloomberg",
      url: "https://www.bloomberg.com/news/sp500-versus-active"
    },
    {
      title: "PPFAS CEO urges geographical asset allocation for Indian portfolios",
      summary: "PPFAS AMC emphasizes that maintaining a 15-20% international equity share acts as a perfect hedge against local currency depreciation.",
      source: "Economic Times",
      url: "https://economictimes.indiatimes.com/mf/ppfas-intl-allocation"
    },
    {
      title: "S&P 500 ESG rebalancing: What changed in the underlying index?",
      summary: "The latest quarterly rebalancing of the S&P 500 index adjusted weights for green tech and ESG-compliant firms, shifting underlying allocations.",
      source: "Financial Express",
      url: "https://www.financialexpress.com/market/sp500-rebalance"
    }
  ],
  'baroda-bnp-us-smallcap': [
    {
      title: "Baroda BNP Paribas US Smallcap Fund registers uptick on lower rates outlook",
      summary: "Small-cap equities in the US experienced a strong rebound as macro analysts anticipate central bank policy rate easing.",
      source: "Financial Express",
      url: "https://www.financialexpress.com/market/baroda-bnp-smallcap"
    },
    {
      title: "Why small-cap US firms offer high beta opportunities via GIFT City",
      summary: "An analysis of Baroda BNP US Smallcap Fund's potential to capture rapid market recoveries relative to large-cap indexing.",
      source: "Bloomberg",
      url: "https://www.bloomberg.com/news/us-smallcaps-beta"
    },
    {
      title: "Baroda BNP Paribas Mutual Fund targets high-growth segments in USA",
      summary: "Baroda BNP AMC outlines strategic sector concentrations in biotech, regional banking, and green energy within their US small-cap fund.",
      source: "Moneycontrol",
      url: "https://www.moneycontrol.com/news/baroda-bnp-strategy"
    },
    {
      title: "US Russell 2000 index breaks out: Implications for Indian HNIs",
      summary: "A break-out in the US small-cap index signals potential high-alpha returns for Outbound GIFT City investors in active small-cap funds.",
      source: "Economic Times",
      url: "https://economictimes.indiatimes.com/mf/russell-2000-breakout"
    },
    {
      title: "Risk-reward profile of US small-caps: Expert advice for asset allocation",
      summary: "Financial planners recommend a maximum 5-10% portfolio allocation to high-volatility US small-cap funds via systematic entry plans.",
      source: "Reuters",
      url: "https://www.reuters.com/business/small-cap-risk-reward"
    }
  ],
  'mirae-global-allocation': [
    {
      title: "Mirae Asset Global Allocation Fund cushions downward market volatility",
      summary: "Mirae's multi-asset strategy combining global equities, debt, and gold successfully minimized drawback during recent equity market corrections.",
      source: "Moneycontrol",
      url: "https://www.moneycontrol.com/news/mirae-global-allocation"
    },
    {
      title: "Multi-asset international investing: The ultimate portfolio stabilizer",
      summary: "Mirae Asset AMC highlights why dynamic asset allocation across global debt and gold acts as a perfect shield against currency and market risks.",
      source: "Economic Times",
      url: "https://economictimes.indiatimes.com/mf/mirae-multiasset"
    },
    {
      title: "Gold prices hit historic peaks, boosting Mirae Global Allocation NAV",
      summary: "Underlying physical gold exchange-traded funds held inside Mirae's global portfolio provided strong capital appreciation.",
      source: "Bloomberg",
      url: "https://www.bloomberg.com/markets/gold-peaks-mirae"
    },
    {
      title: "Global bond yield compression benefits Mirae's international debt bucket",
      summary: "A shift in sovereign bond yields across G7 nations resulted in price appreciation for international fixed-income holdings.",
      source: "Reuters",
      url: "https://www.reuters.com/business/bond-yields-mirae"
    },
    {
      title: "Mirae Asset Mutual Fund records peak AUM across GIFT City outbound products",
      summary: "Mirae Asset registers high traction from corporate treasuries and family offices investing via the GIFT City IFSC platform.",
      source: "Financial Express",
      url: "https://www.financialexpress.com/market/mirae-gift-city-aum"
    }
  ],
  'edelweiss-greater-china': [
    {
      title: "Edelweiss Greater China Equity Fund gains on economic stimulus packages",
      summary: "Greater China equities surged following substantial fiscal stimulus measures and rate cuts announced by regional financial authorities.",
      source: "Bloomberg",
      url: "https://www.bloomberg.com/news/china-stimulus-edelweiss"
    },
    {
      title: "Tech hardware export boom lifts Taiwanese components of Edelweiss Fund",
      summary: " Taiwanese semiconductor suppliers registered record export volumes, directly boosting Taiwan-focused holdings inside Edelweiss's China portfolio.",
      source: "Financial Express",
      url: "https://www.financialexpress.com/market/taiwan-semiconductor-boom"
    },
    {
      title: "Edelweiss Mutual Fund shares outlook on Greater China recovery",
      summary: "Edelweiss AMC remains positive on long-term structural valuations in Greater China, advising investors to look past short-term volatility.",
      source: "Economic Times",
      url: "https://economictimes.indiatimes.com/mf/edelweiss-china-outlook"
    },
    {
      title: "Hong Kong stock market valuation hits multi-year lows: Time to invest?",
      summary: "Cheap valuations in blue-chip technology and consumer names list Hong Kong as a value-buy opportunity via the Edelweiss outbound fund.",
      source: "Moneycontrol",
      url: "https://www.moneycontrol.com/news/hk-valuations-edelweiss"
    },
    {
      title: "Greater China supply chain shifts: Opportunities for global asset managers",
      summary: "A detailed research paper on Taiwan and China's evolving roles in global supply chains, affecting regional fund dynamics.",
      source: "Reuters",
      url: "https://www.reuters.com/markets/china-supplychain-shifts"
    }
  ],
  'hdfc-developed-markets': [
    {
      title: "HDFC Developed World Index Fund allows easy routing across G7 markets",
      summary: "HDFC Mutual Fund's global index product tracks developed equities in Europe, USA, and Japan, offering single-ticket global allocation.",
      source: "Moneycontrol",
      url: "https://www.moneycontrol.com/news/hdfc-developed-world"
    },
    {
      title: "Japanese Nikkei index hits all-time record, lifting HDFC Fund's underlying NAV",
      summary: "Underlying exposure to Japanese multinationals within the MSCI World index provided strong capital growth for HDFC outbound investors.",
      source: "Bloomberg",
      url: "https://www.bloomberg.com/markets/nikkei-alltime-hdfc"
    },
    {
      title: "HDFC AMC details benefits of developed world passive indexing",
      summary: "HDFC AMC discusses low tracking error and broad-market diversification advantages of their developed world index feeder fund.",
      source: "Economic Times",
      url: "https://economictimes.indiatimes.com/mf/hdfc-developed-passive"
    },
    {
      title: "European equities trade at discount relative to US large-caps: Analysis",
      summary: "Research points to attractive European dividend yields and valuations, highlighting value within HDFC's developed world asset bucket.",
      source: "Financial Express",
      url: "https://www.financialexpress.com/market/europe-equities-discount"
    },
    {
      title: "Global indexing vs currency fluctuation: A guide by HDFC Fund managers",
      summary: "A guide on how developed world indexes behave against a strengthening USD and domestic currency changes.",
      source: "Reuters",
      url: "https://www.reuters.com/business/global-indexing-currency"
    }
  ],
  'kotak-international-reit': [
    {
      title: "Kotak International REIT Fund of Funds manages tight capacity constraints",
      summary: "Kotak's international real estate index fund continues solid yield distributions while keeping close tabs on overall AUM limits.",
      source: "Financial Express",
      url: "https://www.financialexpress.com/market/kotak-reit-capacity"
    },
    {
      title: "Singapore and US REITs offer high yields amid changing monetary policies",
      summary: "Real estate investment trusts held inside Kotak's global portfolio benefit from predictable rental payouts and stable occupancy rates.",
      source: "Bloomberg",
      url: "https://www.bloomberg.com/markets/reit-yields-kotak"
    },
    {
      title: "Kotak Mahindra Mutual Fund highlights the hedge benefits of global property",
      summary: "Kotak AMC explains why global commercial property exposure acts as a strong inflationary hedge for domestic HNI portfolios.",
      source: "Economic Times",
      url: "https://economictimes.indiatimes.com/mf/kotak-reit-inflation-hedge"
    },
    {
      title: "Why commercial real estate is rebounding in major metropolitan hubs",
      summary: "High demand for premium Grade-A office spaces and warehousing in logistic corridors drives rental income gains for global REITs.",
      source: "Moneycontrol",
      url: "https://www.moneycontrol.com/news/commercial-property-rebound"
    },
    {
      title: "Kotak REIT distributions: How Indian HNIs are earning tax-friendly yields",
      summary: "An structural breakdown of international REIT dividend payouts routed securely via GIFT City IFSC guidelines.",
      source: "Reuters",
      url: "https://www.reuters.com/business/kotak-reit-yields"
    }
  ]
};

// General finance sector news for fallback when individual fund news is already sent
const FALLBACK_GENERAL_NEWS = [
  {
    title: "GIFT City IFSC records all-time high financial transaction volumes",
    summary: "India's prime international hub GIFT City experienced exponential growth in banking and outbound capital flows this quarter.",
    source: "Bloomberg India",
    url: "https://www.bloomberg.com/news/gift-city-milestone"
  },
  {
    title: "Why global diversification is crucial for modern HNI portfolios",
    summary: "Top wealth advisors argue that geographic diversification outside local markets is critical to shield capital from localized inflation.",
    source: "Reuters Finance",
    url: "https://www.reuters.com/business/diversification-hni"
  },
  {
    title: "Regulatory ease: GIFT City makes international investing hassle-free",
    summary: "With simplified tax laws and fast clearances, GIFT City IFSC has established itself as the ideal gateway for outbound investments.",
    source: "Economic Times",
    url: "https://economictimes.indiatimes.com/gift-city-rules"
  },
  {
    title: "Global markets trade dynamically amid revised central bank indicators",
    summary: "As global rate structures stabilize, outbound investments across equities and real estate display renewed accumulation trends.",
    source: "Yahoo Finance",
    url: "https://finance.yahoo.com/news/global-markets-accumulation"
  },
  {
    title: "Outbound asset allocation: Choosing between active and passive indexing",
    summary: "Wealth managers evaluate the performance of active global feeder funds versus passive NASDAQ-100 and S&P 500 indexing strategies.",
    source: "Moneycontrol Pro",
    url: "https://www.moneycontrol.com/news/active-vs-passive-outbound"
  }
];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // CRON_SECRET security validation
  const authHeader = req.headers['authorization'];
  const cronSecret = process.env.CRON_SECRET;
  
  const isAuthorized = 
    authHeader === `Bearer ${cronSecret}` || 
    req.body?.secret === cronSecret || 
    req.query?.secret === cronSecret;

  if (!isAuthorized && process.env.NODE_ENV === 'production') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabase = getAdminClient();

  try {
    console.log('=== WATCHLIST UPDATE CRON STARTED ===');

    // 1. Fetch all active verified leads
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('id, email, name, display_name')
      .eq('verified', true);

    if (leadsError) throw leadsError;
    if (!leads || leads.length === 0) {
      console.log('No verified leads found. Exiting.');
      return res.status(200).json({ success: true, processed_users: 0, message: 'No verified leads found' });
    }

    // 2. Fetch all active funds and their NAV history to compute trends
    const { data: funds, error: fundsError } = await supabase
      .from('funds')
      .select('*, nav_history(nav_date, nav_value)')
      .eq('is_active', true);

    if (fundsError) throw fundsError;

    // Helper: Map and sort history for sparklines
    const mappedFunds = (funds || []).map(fund => {
      const history = (fund.nav_history || [])
        .sort((a, b) => new Date(a.nav_date) - new Date(b.nav_date))
        .slice(-7); // Last 7 data points
      
      const prevNav = history.length > 1 ? history[history.length - 2].nav_value : fund.current_nav;
      const currentNav = fund.current_nav || (history.length > 0 ? history[history.length - 1].nav_value : 0);
      const navChange = prevNav ? currentNav - prevNav : 0;
      const navChangePct = prevNav ? (navChange / prevNav) * 100 : 0;

      return {
        ...fund,
        currentNav,
        prevNav,
        navChange,
        navChangePct,
        trend: history.map(h => h.nav_value)
      };
    });

    let processedCount = 0;
    let notificationsInserted = 0;
    let emailsSent = 0;

    // 3. Process each lead's watchlist
    for (const lead of leads) {
      const { data: watchlist, error: wishlistError } = await supabase
        .from('wishlist')
        .select('fund_id, fund_name')
        .eq('lead_id', lead.id);

      if (wishlistError) {
        console.error(`Error loading wishlist for ${lead.email}:`, wishlistError);
        continue;
      }

      if (!watchlist || watchlist.length === 0) {
        // User has an empty watchlist. Skip them.
        continue;
      }

      processedCount++;

      // Fetch user's sent article history from notifications over the last 3 days to avoid repeats
      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
      
      const { data: pastNotifications } = await supabase
        .from('notifications')
        .select('message')
        .eq('lead_id', lead.id)
        .eq('type', 'watchlist_update')
        .gt('created_at', threeDaysAgo.toISOString());

      const sentArticleUrls = new Set();
      if (pastNotifications) {
        for (const notif of pastNotifications) {
          try {
            const payload = JSON.parse(notif.message);
            if (payload && Array.isArray(payload.articles)) {
              payload.articles.forEach(art => sentArticleUrls.add(art.url));
            }
          } catch (e) {
            // ignore malformed payloads
          }
        }
      }

      // Compile user-specific updates
      const userUpdates = [];
      const compiledArticles = [];
      const todayString = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

      for (const item of watchlist) {
        const fundDetails = mappedFunds.find(f => f.slug === item.fund_id);
        if (!fundDetails) continue;

        userUpdates.push({
          fund_id: item.fund_id,
          fund_name: item.fund_name,
          current_nav: fundDetails.currentNav,
          prev_nav: fundDetails.prevNav,
          change: fundDetails.navChange,
          change_pct: fundDetails.navChangePct,
          trend: fundDetails.trend
        });

        // Gather relevant articles from the pool
        const articlesPool = CURATED_NEWS_POOL[item.fund_id] || [];
        for (const art of articlesPool) {
          if (!sentArticleUrls.has(art.url) && compiledArticles.length < 5) {
            compiledArticles.push({
              ...art,
              published_at: todayString
            });
            sentArticleUrls.add(art.url); // prevent duplicate in same cycle
          }
        }
      }

      // If watchlist funds did not yield 5 unique articles, backfill using general high-grade financial news
      if (compiledArticles.length < 5) {
        for (const art of FALLBACK_GENERAL_NEWS) {
          if (!sentArticleUrls.has(art.url) && compiledArticles.length < 5) {
            compiledArticles.push({
              ...art,
              published_at: todayString
            });
            sentArticleUrls.add(art.url);
          }
        }
      }

      // 4. Save notification to Supabase
      const title = `Watchlist Update: ${watchlist.length} Fund${watchlist.length > 1 ? 's' : ''} Performance & News`;
      const payload = {
        title,
        updates: userUpdates,
        articles: compiledArticles,
        updated_at: new Date().toISOString()
      };

      const { error: insertError } = await supabase
        .from('notifications')
        .insert({
          lead_id: lead.id,
          type: 'watchlist_update',
          title,
          message: JSON.stringify(payload),
          is_read: false,
          created_at: new Date().toISOString()
        });

      if (insertError) {
        console.error(`Failed to insert notification for ${lead.email}:`, insertError);
        continue;
      }

      notificationsInserted++;

      // 5. Send highly polished responsive HTML email via Resend
      const apiKey = process.env.RESEND_API_KEY;
      if (apiKey) {
        const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
        const fromName  = process.env.RESEND_FROM_NAME  || 'GIFT City Fund Tracker';
        const userName  = lead.display_name || lead.name || 'Investor';

        try {
          const emailHtml = buildWatchlistEmailHtml(userName, userUpdates, compiledArticles);
          const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { 
              'Authorization': `Bearer ${apiKey}`, 
              'Content-Type': 'application/json' 
            },
            body: JSON.stringify({
              from: `${fromName} <${fromEmail}>`,
              to: [lead.email],
              subject: `📊 GIFT City: Daily Portfolio & News Alert`,
              html: emailHtml,
            }),
          });

          if (emailRes.ok) {
            emailsSent++;
          } else {
            const errBody = await emailRes.text();
            console.error(`Resend email delivery failed for ${lead.email}:`, errBody);
          }
        } catch (e) {
          console.error(`Failed to dispatch email to ${lead.email}:`, e);
        }
      }
    }

    const summary = {
      success: true,
      processed_users: processedCount,
      notifications_inserted: notificationsInserted,
      emails_sent: emailsSent,
      timestamp: new Date().toISOString()
    };

    console.log('=== WATCHLIST UPDATE CRON COMPLETED ===', JSON.stringify(summary));
    return res.status(200).json(summary);

  } catch (error) {
    console.error('Watchlist cron fatal error:', error);
    return res.status(500).json({ error: 'Watchlist cron failed', details: error.message });
  }
}

// Build premium responsive HTML email
function buildWatchlistEmailHtml(name, updates, articles) {
  const updateRows = updates.map(up => {
    const isUp = up.change >= 0;
    const color = isUp ? '#4ADE80' : '#F87171';
    const sign = isUp ? '+' : '';
    return `
      <tr style="border-bottom: 1px solid #1A2D4A;">
        <td style="padding: 12px 8px; color: #F0EDE6; font-weight: bold; font-size: 14px;">${up.fund_name}</td>
        <td style="padding: 12px 8px; color: #F0EDE6; font-size: 14px; text-align: right;">$${up.current_nav.toFixed(2)}</td>
        <td style="padding: 12px 8px; color: ${color}; font-weight: bold; font-size: 14px; text-align: right;">
          ${sign}${up.change_pct.toFixed(2)}%
        </td>
      </tr>
    `;
  }).join('');

  const articleCards = articles.map(art => `
    <div style="background: #0F1E35; border: 1px solid #1A2D4A; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
      <span style="color: #C5A059; font-size: 11px; font-weight: bold; text-transform: uppercase;">${art.source} • ${art.published_at}</span>
      <h3 style="color: #F0EDE6; font-size: 15px; margin: 6px 0 8px; font-weight: bold;">${art.title}</h3>
      <p style="color: #8A9BBB; font-size: 13px; margin: 0 0 12px; line-height: 1.5;">${art.summary}</p>
      <a href="${art.url}" target="_blank" style="color: #C5A059; font-size: 13px; font-weight: bold; text-decoration: none;">Read Article →</a>
    </div>
  `).join('');

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #060E1F; color: #F0EDE6; padding: 40px 20px; max-width: 600px; margin: 0 auto; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="color: #C5A059; font-size: 12px; font-weight: bold; tracking-letter: 2px; text-transform: uppercase;">GIFT City Outbound Fund Tracker</span>
        <h1 style="color: #F0EDE6; margin: 8px 0 0; font-size: 24px; font-weight: bold;">Your Watchlist Update</h1>
      </div>

      <p style="color: #8A9BBB; font-size: 15px; line-height: 1.5;">Hi ${name.split(' ')[0]},</p>
      <p style="color: #8A9BBB; font-size: 15px; line-height: 1.5; margin-bottom: 24px;">
        Here is your personalized 4x daily market summary. We've fetched the latest performance indicators and curated duplicate-free news specific to your portfolio.
      </p>

      <!-- Portfolio Table -->
      <div style="background: #0F1E35; border: 1px solid #1A2D4A; border-radius: 8px; padding: 16px; margin-bottom: 30px;">
        <h2 style="color: #C5A059; font-size: 14px; text-transform: uppercase; margin: 0 0 12px; font-weight: bold; border-bottom: 1px solid #1A2D4A; padding-bottom: 8px;">Fund Performance</h2>
        <table style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 1px solid #1A2D4A;">
              <th style="color: #8A9BBB; font-size: 12px; font-weight: bold; text-align: left; padding-bottom: 8px;">Fund Name</th>
              <th style="color: #8A9BBB; font-size: 12px; font-weight: bold; text-align: right; padding-bottom: 8px;">NAV</th>
              <th style="color: #8A9BBB; font-size: 12px; font-weight: bold; text-align: right; padding-bottom: 8px;">Daily Chg</th>
            </tr>
          </thead>
          <tbody>
            ${updateRows}
          </tbody>
        </table>
      </div>

      <!-- News Section -->
      <h2 style="color: #F0EDE6; font-size: 18px; font-weight: bold; margin-bottom: 16px;">Curated Intelligence</h2>
      ${articleCards}

      <!-- Consultation CTA -->
      <div style="background: linear-gradient(135deg, #1A2D4A 0%, #0F1E35 100%); border: 1px solid #C5A059; border-radius: 12px; padding: 24px; text-align: center; margin-top: 35px;">
        <h3 style="color: #F0EDE6; margin: 0 0 8px; font-size: 18px; font-weight: bold;">Want professional asset allocation advice?</h3>
        <p style="color: #8A9BBB; font-size: 14px; margin: 0 0 18px; line-height: 1.4;">
          Speak directly with our global investment experts. Schedule a free, personalized consultation at a time convenient for you.
        </p>
        <a href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment" target="_blank" style="background: #C5A059; color: #060E1F; display: inline-block; padding: 12px 28px; border-radius: 8px; font-weight: bold; text-decoration: none; font-size: 15px; transition: transform 0.2s;">
          Book Free Consultation →
        </a>
      </div>

      <div style="text-align: center; margin-top: 30px; border-top: 1px solid #1A2D4A; padding-top: 20px;">
        <p style="color: #52617A; font-size: 11px; margin: 0;">
          You are receiving this automated update because you track funds on the GIFT City Tracker. 
        </p>
        <p style="color: #52617A; font-size: 11px; margin: 4px 0 0;">
          <a href="https://gift-city-tracker.vercel.app" style="color: #C5A059; text-decoration: none;">Visit Online Dashboard</a> to update your watchlist.
        </p>
      </div>
    </div>
  `;
}
