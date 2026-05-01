// lib/dataMapper.js

/**
 * Maps a single fund record from Supabase to the format expected by the frontend components.
 */
export function mapFundData(supabaseFund) {
  if (!supabaseFund) return null;

  return {
    id: supabaseFund.slug,
    slug: supabaseFund.slug,
    name: supabaseFund.name,
    shortName: supabaseFund.name.split(' ').slice(0, 3).join(' '), // Fallback shortname
    amc: supabaseFund.amc,
    type: capitalize(supabaseFund.type || 'Equity'),
    subtype: supabaseFund.type === 'fund_of_funds' ? 'Fund of Funds' : capitalize(supabaseFund.type),
    currency: supabaseFund.currency || 'USD',
    nav: supabaseFund.current_nav ? parseFloat(supabaseFund.current_nav) : null,
    navDate: supabaseFund.nav_date,
    status: supabaseFund.status?.toLowerCase() || 'open',
    minInvestment: supabaseFund.min_investment ? parseInt(supabaseFund.min_investment) : 500000,
    isin: supabaseFund.isin,
    returns: {
      "1M": null, // Not in DB yet
      "3M": null, // Not in DB yet
      "6M": null, // Not in DB yet
      "1Y": supabaseFund.return_1y ? parseFloat(supabaseFund.return_1y) : null,
      "SI": supabaseFund.return_since_inception ? parseFloat(supabaseFund.return_since_inception) : null,
    },
    inceptionDate: supabaseFund.inception_date,
    aum: supabaseFund.aum_usd ? parseFloat(supabaseFund.aum_usd) : null,
    expenseRatio: supabaseFund.expense_ratio ? parseFloat(supabaseFund.expense_ratio) : null,
    benchmark: supabaseFund.benchmark,
    description: supabaseFund.description,
    highlights: supabaseFund.highlights || [],
    risk: supabaseFund.risk_level || 'Moderate',
    nfoOpenDate: supabaseFund.nfo_opens,
    nfoCloseDate: supabaseFund.nfo_closes,
    nfoPrice: supabaseFund.nfo_price ? parseFloat(supabaseFund.nfo_price) : 10.00,
    closedReason: supabaseFund.closed_reason || null,
    consultUrl: "https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment",
    navHistory: supabaseFund.nav_history
      ? supabaseFund.nav_history
          .map(h => ({
            date: h.nav_date ? h.nav_date.substring(0, 10) : '', // YYYY-MM-DD for accurate ordering
            nav: parseFloat(h.nav_value)
          }))
          .filter(h => h.date && !isNaN(h.nav))
          .sort((a, b) => new Date(a.date) - new Date(b.date)) // Always sort oldest→newest
      : []
  };
}

function capitalize(s) {
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');
}
