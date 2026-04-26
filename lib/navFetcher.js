// lib/navFetcher.js
// ============================================================
// Fetches real NAV data for GIFT City funds using ISIN numbers.
//
// Strategy:
//   1. Try AMFI NAV file (free, official, updated daily)
//      → Search by ISIN in the file
//   2. Try mfapi.in (free, indexed from AMFI)
//      → Search scheme code by ISIN, then fetch NAV history
//   3. If both fail → return { nav: null, source: 'manual' }
//      Admin must enter NAV manually in dashboard
//
// NOTE: GIFT City / IFSCA funds are NOT always on AMFI because
// they are offshore USD-denominated structures. Some Indian AMCs
// register both a domestic and GIFT City version — the GIFT City
// one may have a different ISIN and may NOT appear in AMFI.
// This fetcher handles that gracefully.
// ============================================================

const AMFI_NAV_URL = 'https://www.amfiindia.com/spages/NAVAll.txt';
const MFAPI_SEARCH_URL = 'https://api.mfapi.in/mf/search';
const MFAPI_FUND_URL = 'https://api.mfapi.in/mf';

/**
 * Fetch and parse the AMFI NAV file.
 * Returns a Map of ISIN → { nav, date, schemeName, schemeCode }
 */
async function fetchAMFINavMap() {
  const res = await fetch(AMFI_NAV_URL, {
    next: { revalidate: 3600 }, // cache for 1 hour in Next.js
  });

  if (!res.ok) {
    throw new Error(`AMFI NAV file fetch failed: ${res.status}`);
  }

  const text = await res.text();
  const lines = text.split('\n');
  const navMap = new Map();

  for (const line of lines) {
    // Format: SchemeCode;ISINGrowth;ISINDivReinvest;SchemeName;NAV;Date
    const parts = line.split(';');
    if (parts.length < 6) continue;

    const [schemeCode, isinGrowth, isinDivReinvest, schemeName, navStr, dateStr] = parts;

    const nav = parseFloat(navStr);
    if (isNaN(nav)) continue;

    const entry = {
      schemeCode: schemeCode.trim(),
      schemeName: schemeName.trim(),
      nav,
      date: dateStr.trim(),
    };

    // Index by both ISINs
    if (isinGrowth && isinGrowth.trim() !== '-' && isinGrowth.trim().length > 5) {
      navMap.set(isinGrowth.trim(), entry);
    }
    if (isinDivReinvest && isinDivReinvest.trim() !== '-' && isinDivReinvest.trim().length > 5) {
      navMap.set(isinDivReinvest.trim(), entry);
    }
  }

  return navMap;
}

/**
 * Look up scheme code via mfapi.in search, then fetch NAV history.
 * Returns { nav, date, schemeCode, history } or null
 */
async function fetchFromMfapi(isin) {
  try {
    // Step 1: search for scheme code by ISIN
    const searchRes = await fetch(`${MFAPI_SEARCH_URL}?q=${isin}`);
    if (!searchRes.ok) return null;

    const searchData = await searchRes.json();
    if (!searchData || searchData.length === 0) return null;

    const schemeCode = searchData[0].schemeCode;

    // Step 2: fetch NAV and history for that scheme code
    const fundRes = await fetch(`${MFAPI_FUND_URL}/${schemeCode}`);
    if (!fundRes.ok) return null;

    const fundData = await fundRes.json();
    if (!fundData || !fundData.data || fundData.data.length === 0) return null;

    const latest = fundData.data[0];
    const history = fundData.data.slice(0, 365).map(d => ({
      date: d.date,
      nav: parseFloat(d.nav),
    }));

    return {
      schemeCode: String(schemeCode),
      schemeName: fundData.meta?.scheme_name || '',
      nav: parseFloat(latest.nav),
      date: latest.date,
      history,
    };
  } catch {
    return null;
  }
}

/**
 * Parse AMFI date format "DD-MMM-YYYY" to "YYYY-MM-DD"
 */
function parseAMFIDate(dateStr) {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().split('T')[0];
  } catch {
    return null;
  }
}

/**
 * Main export: fetch NAV for a single fund by ISIN
 * Returns { nav, date, schemeCode, source, history }
 * source is 'amfi', 'mfapi', or 'manual' (null nav = needs manual entry)
 */
export async function fetchNavByIsin(isin) {
  if (!isin) {
    return { nav: null, date: null, schemeCode: null, source: 'manual', history: [] };
  }

  // Try AMFI first (fastest, most reliable)
  try {
    const navMap = await fetchAMFINavMap();
    const entry = navMap.get(isin);

    if (entry) {
      return {
        nav: entry.nav,
        date: parseAMFIDate(entry.date),
        schemeCode: entry.schemeCode,
        schemeName: entry.schemeName,
        source: 'amfi',
        history: [], // AMFI file only has latest NAV, not history
      };
    }
  } catch (err) {
    console.error(`AMFI fetch error for ISIN ${isin}:`, err.message);
  }

  // Try mfapi.in (has history but slower)
  try {
    const mfapiResult = await fetchFromMfapi(isin);
    if (mfapiResult) {
      return {
        nav: mfapiResult.nav,
        date: parseAMFIDate(mfapiResult.date),
        schemeCode: mfapiResult.schemeCode,
        schemeName: mfapiResult.schemeName,
        source: 'mfapi',
        history: mfapiResult.history,
      };
    }
  } catch (err) {
    console.error(`mfapi fetch error for ISIN ${isin}:`, err.message);
  }

  // Not found on any source — GIFT City fund may need manual NAV entry
  console.warn(`NAV not found for ISIN ${isin} — needs manual entry`);
  return { nav: null, date: null, schemeCode: null, source: 'manual', history: [] };
}

/**
 * Fetch NAVs for multiple funds at once.
 * Pre-loads the AMFI file once (shared across all funds) to avoid N API calls.
 * Returns array of { isin, ...navResult }
 */
export async function fetchAllNavs(funds) {
  // Pre-load AMFI file once
  let amfiMap = new Map();
  try {
    amfiMap = await fetchAMFINavMap();
  } catch (err) {
    console.error('Could not load AMFI NAV file:', err.message);
  }

  const results = await Promise.allSettled(
    funds.map(async (fund) => {
      const { isin, slug } = fund;
      if (!isin) return { slug, isin: null, nav: null, source: 'manual', history: [] };

      // Check AMFI map first (already loaded)
      const amfiEntry = amfiMap.get(isin);
      if (amfiEntry) {
        return {
          slug,
          isin,
          nav: amfiEntry.nav,
          date: parseAMFIDate(amfiEntry.date),
          schemeCode: amfiEntry.schemeCode,
          source: 'amfi',
          history: [],
        };
      }

      // Fall through to mfapi if not in AMFI
      const mfapi = await fetchFromMfapi(isin);
      if (mfapi) {
        return {
          slug,
          isin,
          nav: mfapi.nav,
          date: parseAMFIDate(mfapi.date),
          schemeCode: mfapi.schemeCode,
          source: 'mfapi',
          history: mfapi.history,
        };
      }

      return { slug, isin, nav: null, date: null, source: 'manual', history: [] };
    })
  );

  return results.map((r, i) =>
    r.status === 'fulfilled'
      ? r.value
      : { slug: funds[i].slug, isin: funds[i].isin, nav: null, source: 'error', error: r.reason?.message }
  );
}
