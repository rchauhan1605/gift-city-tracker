/**
 * Deterministic AI Insights and Portfolio Telemetry Engine
 * Computes investment diagnostics locally at millisecond speeds with no external dependencies.
 */

/**
 * Calculates 7-day momentum comparing the latest NAV to the simple moving average (SMA).
 * Returns: { score: number, status: 'Bullish'|'Bearish'|'Neutral', changePct: number, detail: string }
 */
export function calculate7DayMomentum(navHistory = []) {
  if (!navHistory || navHistory.length < 2) {
    return {
      score: 0,
      status: 'Neutral',
      changePct: 0,
      detail: 'Insufficient historical data points to evaluate trend momentum.'
    };
  }

  // Use up to the last 7 entries
  const recentHistory = navHistory.slice(-7);
  const latestNav = recentHistory[recentHistory.length - 1].nav;
  
  const sum = recentHistory.reduce((a, b) => a + b.nav, 0);
  const average = sum / recentHistory.length;

  if (average === 0) {
    return { score: 0, status: 'Neutral', changePct: 0, detail: 'NAV average calculation yielded zero.' };
  }

  const changePct = ((latestNav - average) / average) * 100;

  if (changePct > 0.5) {
    return {
      score: 1,
      status: 'Bullish',
      changePct,
      detail: `Trading strongly above the 7-day average (+${changePct.toFixed(2)}%), indicating active upward momentum.`
    };
  } else if (changePct < -0.5) {
    return {
      score: -1,
      status: 'Bearish',
      changePct,
      detail: `Trading below the 7-day average (${changePct.toFixed(2)}%), reflecting recent consolidation or price pull-backs.`
    };
  } else {
    return {
      score: 0,
      status: 'Neutral',
      changePct,
      detail: `Consolidating within narrow bounds (+${changePct.toFixed(2)}%) relative to the 7-day moving average.`
    };
  }
}

/**
 * Calculates standard deviation volatility ratio of the last 7 NAV points.
 * Returns: { score: number, stdDev: number, ratio: number, level: 'Low'|'Moderate'|'High', detail: string }
 */
export function calculateVolatility(navHistory = []) {
  if (!navHistory || navHistory.length < 3) {
    return {
      score: 0,
      stdDev: 0,
      ratio: 0,
      level: 'Low',
      detail: 'Insufficient history to run standard deviation volatility analytics.'
    };
  }

  const recentHistory = navHistory.slice(-7);
  const values = recentHistory.map(h => h.nav);
  const N = values.length;
  
  const mean = values.reduce((a, b) => a + b, 0) / N;
  if (mean === 0) return { score: 0, stdDev: 0, ratio: 0, level: 'Low', detail: 'Zero mean NAV.' };

  const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / N;
  const stdDev = Math.sqrt(variance);
  const ratio = stdDev / mean;

  if (ratio > 0.03) {
    return {
      score: -1,
      stdDev,
      ratio,
      level: 'High',
      detail: 'High Volatility Alert: Underlying assets are experiencing elevated price swings. Consider asset balancing.'
    };
  } else if (ratio > 0.01) {
    return {
      score: 0,
      stdDev,
      ratio,
      level: 'Moderate',
      detail: 'Moderate Volatility: Standard price adjustments aligned with global indexes.'
    };
  } else {
    return {
      score: 1,
      stdDev,
      ratio,
      level: 'Low',
      detail: 'Low Volatility: Consolidated, stable price movement indicating low defensive risk.'
    };
  }
}

/**
 * Maps fund slugs to high-level regional and sector buckets.
 */
const FUND_SECTOR_MAPS = {
  'dsp-global-equity':         { sector: 'Global Growth', region: 'Global' },
  'ppfas-nasdaq-100':          { sector: 'US Technology', region: 'US' },
  'ppfas-sp500':               { sector: 'US Largecap', region: 'US' },
  'baroda-bnp-us-smallcap':    { sector: 'US Smallcap', region: 'US' },
  'mirae-global-allocation':   { sector: 'Multi-Asset', region: 'Global' },
  'edelweiss-greater-china':   { sector: 'China Equity', region: 'Greater China' },
  'hdfc-developed-markets':    { sector: 'Developed Markets', region: 'Global' },
  'kotak-international-reit':  { sector: 'Global Real Estate', region: 'Global' }
};

/**
 * Formulates portfolio-level asset allocation and regional diversification recommendations.
 */
export function calculateDiversification(wishlistFunds = []) {
  if (!wishlistFunds || wishlistFunds.length === 0) {
    return {
      score: 0,
      level: 'Unallocated',
      regions: {},
      sectors: {},
      recommendations: [
        'Add at least 2 mutual funds to your watchlist to enable active diversification indexing.',
        'Explore hybrid allocation and regional stimulus equities to secure international currency offsets.'
      ],
      summary: 'Your watchlist has no active assets allocated. Construct your custom overseas portfolio by saving funds.'
    };
  }

  const regions = {};
  const sectors = {};
  const totalFunds = wishlistFunds.length;

  wishlistFunds.forEach(fund => {
    const meta = FUND_SECTOR_MAPS[fund.id] || { sector: fund.type || 'Other', region: 'Global' };
    regions[meta.region] = (regions[meta.region] || 0) + 1;
    sectors[meta.sector] = (sectors[meta.sector] || 0) + 1;
  });

  // Calculate percentages
  const regionShares = {};
  Object.keys(regions).forEach(k => {
    regionShares[k] = parseFloat(((regions[k] / totalFunds) * 100).toFixed(1));
  });

  const sectorShares = {};
  Object.keys(sectors).forEach(k => {
    sectorShares[k] = parseFloat(((sectors[k] / totalFunds) * 100).toFixed(1));
  });

  const recommendations = [];
  let score = 50;
  let level = 'Moderate';
  let summary = 'Your portfolio contains a balanced variety of global asset channels.';

  const usShare = regionShares['US'] || 0;
  if (usShare === 100 && totalFunds >= 1) {
    score = 25;
    level = 'Concentrated';
    summary = 'High concentration warning: Your watchlist is 100% focused on US index channels, leaving you exposed to unilateral dollar policies.';
    recommendations.push(
      'Geographic Offset: Consider adding Edelweiss Greater China to gain exposure to Asian semiconductor cycles.',
      'Defensive Shield: Add Mirae Asset Global Allocation to offset index swings with fixed-income and gold reserves.'
    );
  } else if (usShare > 65) {
    score = 45;
    level = 'Moderately Concentrated';
    summary = 'Moderate concentration: US assets anchor your portfolio. Strategic regional additions will enhance yield resilience.';
    recommendations.push(
      'Regional stimulus hedge: Consider small allocations to emerging offshore sectors like Greater China to offset US tech plateaus.'
    );
  } else if (totalFunds >= 3) {
    score = 85;
    level = 'Highly Diversified';
    summary = 'Outstanding allocation: Your watchlist reflects premium multi-market balancing across different global sectors and asset clusters.';
    recommendations.push(
      'Periodic Audit: Review these fund updates daily to adjust target entry and exit NAV points.'
    );
  } else {
    summary = 'Allocations are starting to distribute. Expand your watchlist to solidify your portfolio diversification index.';
    recommendations.push(
      'Diversify further: Add distinct categories (e.g. Global REITs or Hybrid allocations) to build a resilient HNI portfolio.'
    );
  }

  return {
    score,
    level,
    regions: regionShares,
    sectors: sectorShares,
    recommendations,
    summary
  };
}

/**
 * Calculates aggregated sentiment indicators from a list of compiled news items.
 */
export function calculateAggregateSentiment(articles = []) {
  if (!articles || articles.length === 0) {
    return {
      score: 0,
      level: 'Neutral',
      positiveCount: 0,
      neutralCount: 0,
      negativeCount: 0,
      summary: 'No recent media coverage has been aggregated to compile sentiment indices. Portfolio sentiment remains balanced.'
    };
  }

  let positiveCount = 0;
  let neutralCount = 0;
  let negativeCount = 0;

  articles.forEach(art => {
    const s = art.sentiment || 'neutral';
    if (s === 'positive') positiveCount++;
    else if (s === 'negative') negativeCount++;
    else neutralCount++;
  });

  const total = articles.length;
  const netScore = (positiveCount - negativeCount) / total;

  let level = 'Neutral';
  let summary = 'Media sentiment is balanced with stable market reviews.';

  if (netScore > 0.2) {
    level = 'Positive';
    summary = 'Recent global publications reflect highly constructive growth and offshore stimulus narratives.';
  } else if (netScore < -0.2) {
    level = 'Cautious';
    summary = 'Recent publications reflect cautious global indicators and currency hedge dynamics.';
  }

  return {
    score: parseFloat((netScore * 100).toFixed(1)),
    level,
    positiveCount,
    neutralCount,
    negativeCount,
    summary
  };
}

/**
 * Exposes the orchestration function to generate the complete personalized insights block.
 */
export function generateUserInsights(leadId, wishlistFunds = [], viewedFunds = [], newsItems = []) {
  const allFunds = [...wishlistFunds];
  
  // Add unique viewed funds not in wishlist
  viewedFunds.forEach(vf => {
    if (!allFunds.some(f => f.id === vf.id)) {
      allFunds.push(vf);
    }
  });

  const fundInsights = allFunds.map(fund => {
    const navHistory = fund.navHistory || [];
    return {
      fundId: fund.id || fund.slug,
      fundName: fund.name,
      amc: fund.amc,
      isWishlist: wishlistFunds.some(wf => (wf.id === fund.id || wf.slug === fund.id)),
      momentum: calculate7DayMomentum(navHistory),
      volatility: calculateVolatility(navHistory)
    };
  });

  // Calculate diversification strictly from active wishlist portfolio
  const diversification = calculateDiversification(wishlistFunds);

  // Compile news sentiment
  const sentiment = calculateAggregateSentiment(newsItems);

  // Formulate core takeaways
  const keyTakeaways = [];

  // Takeaway 1: Momentum observations
  const bullishFunds = fundInsights.filter(fi => fi.momentum.status === 'Bullish' && fi.isWishlist);
  if (bullishFunds.length > 0) {
    keyTakeaways.push(
      `Strong Momentum: ${bullishFunds.map(f => f.fundName.split(' ')[0]).join(', ')} displaying strong uptrends, trading well above 7-day NAV averages.`
    );
  } else {
    keyTakeaways.push('Market Consolidation: Watchlist indices are consolidating close to stable 7-day average support positions.');
  }

  // Takeaway 2: Volatility signals
  const highRisk = fundInsights.filter(fi => fi.volatility.level === 'High');
  if (highRisk.length > 0) {
    keyTakeaways.push(
      `Volatility Alert: High volatility indices flagged on ${highRisk.map(f => f.fundName.split(' ')[0]).join(', ')}. Monitor for entry points.`
    );
  }

  // Takeaway 3: Sentiment summaries
  if (sentiment.level === 'Positive') {
    keyTakeaways.push('Bullish Media Sentiment: Market updates suggest favorable macro conditions surrounding your tracking list.');
  }

  return {
    leadId,
    generatedAt: new Date().toISOString(),
    diversification,
    sentiment,
    fundInsights,
    keyTakeaways: keyTakeaways.slice(0, 3)
  };
}
