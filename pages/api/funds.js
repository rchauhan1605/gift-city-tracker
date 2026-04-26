// pages/api/funds.js
// 
// This API auto-fetches NAV data from AMFI for any fund with a known ISIN.
// Call this endpoint from a Vercel Cron Job (vercel.json) every weekday at 8 PM IST.
//
// Vercel Cron setup (add to vercel.json):
// {
//   "crons": [{ "path": "/api/funds?action=refresh", "schedule": "30 14 * * 1-5" }]
// }

import { funds } from '../../data/funds'

const AMFI_URL = 'https://www.amfiindia.com/spages/NAVopen.txt'

async function fetchAmfiNav(isin) {
  try {
    const res = await fetch(AMFI_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      next: { revalidate: 3600 } // Cache for 1 hour
    })
    const text = await res.text()
    const lines = text.split('\n')

    for (const line of lines) {
      if (line.includes(isin)) {
        const parts = line.split(';')
        if (parts.length >= 5) {
          return {
            nav: parseFloat(parts[4]),
            navDate: parts[5]?.trim() || new Date().toISOString().split('T')[0],
          }
        }
      }
    }
    return null
  } catch (err) {
    console.error('AMFI fetch failed:', err)
    return null
  }
}

export default async function handler(req, res) {
  const { action, id } = req.query

  // Return all funds with optional live NAV
  if (!action && !id) {
    return res.status(200).json({
      funds,
      lastUpdated: new Date().toISOString(),
      source: 'static'
    })
  }

  // Return single fund
  if (id) {
    const fund = funds.find(f => f.id === id)
    if (!fund) return res.status(404).json({ error: 'Fund not found' })

    // Try to get live NAV if ISIN available
    let liveNav = null
    if (fund.isin && fund.isin !== 'TBA') {
      liveNav = await fetchAmfiNav(fund.isin)
    }

    return res.status(200).json({
      ...fund,
      ...(liveNav ? { nav: liveNav.nav, navDate: liveNav.navDate, navSource: 'live' } : { navSource: 'cached' })
    })
  }

  // Refresh all NAVs (called by cron job)
  if (action === 'refresh') {
    const results = []
    for (const fund of funds) {
      if (fund.isin && fund.isin !== 'TBA') {
        const liveNav = await fetchAmfiNav(fund.isin)
        if (liveNav) {
          results.push({ id: fund.id, ...liveNav, updated: true })
        } else {
          results.push({ id: fund.id, updated: false, reason: 'Not found in AMFI' })
        }
      }
    }
    return res.status(200).json({
      message: 'NAV refresh complete',
      timestamp: new Date().toISOString(),
      results
    })
  }

  return res.status(400).json({ error: 'Unknown action' })
}