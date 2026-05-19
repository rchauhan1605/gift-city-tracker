import { useState, useEffect } from 'react'
import Head from 'next/head'
import { getStoredUser } from '../lib/userIdentity'
import Header from '../components/Header'
import Link from 'next/link'

export default function WatchlistPage() {
  const [user, setUser] = useState(null)
  const [wishlist, setWishlist] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const u = getStoredUser()
    if (!u) { setLoading(false); return }
    setUser(u)
    fetch(`/api/wishlist/get?email=${encodeURIComponent(u.email)}`)
      .then(r => r.json())
      .then(data => {
        setWishlist(data.wishlist || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  return (
    <>
      <Head>
        <title>My Watchlist | GIFT City Outbound Fund Tracker</title>
        <meta name="description" content="View your saved GIFT City outbound funds. Track your personalised investment watchlist." />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link rel="canonical" href="https://gift-city-tracker.vercel.app/watchlist" />
      </Head>

      <div style={{ background: '#060E1F', minHeight: '100vh' }}>
        <Header />

        <main style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '100px 24px 40px',
          minHeight: '100vh',
        }}>
          <h1 style={{
            fontFamily: 'Cormorant Garamond, serif',
            fontSize: '40px',
            color: '#F0EDE6',
            marginBottom: '8px',
            fontWeight: 700,
          }}>
            My Watchlist
          </h1>
          <p style={{ color: '#8A9BBB', marginBottom: '40px', fontSize: '15px' }}>
            Your saved GIFT City outbound funds
          </p>

          {!user && (
            <div style={{
              background: '#0F1E35',
              border: '1px solid #1A2D4A',
              borderRadius: '12px',
              padding: '40px',
              textAlign: 'center',
              color: '#8A9BBB',
            }}>
              <p style={{ marginBottom: '16px', fontSize: '16px' }}>
                Please sign in to view your watchlist.
              </p>
              <Link href="/" style={{
                color: '#C5A059',
                fontWeight: 700,
                textDecoration: 'none',
              }}>
                ← Browse Funds
              </Link>
            </div>
          )}

          {user && loading && (
            <div style={{ color: '#8A9BBB', fontSize: '15px' }}>
              Loading your watchlist…
            </div>
          )}

          {user && !loading && wishlist.length === 0 && (
            <div style={{
              background: '#0F1E35',
              border: '1px solid #1A2D4A',
              borderRadius: '12px',
              padding: '40px',
              textAlign: 'center',
            }}>
              <p style={{ color: '#8A9BBB', marginBottom: '20px', fontSize: '16px' }}>
                No funds saved yet.
                <br />
                Tap the ♥ heart icon on any fund card to save it here.
              </p>
              <Link href="/" style={{
                background: '#C5A059',
                color: '#060E1F',
                padding: '12px 28px',
                borderRadius: '8px',
                fontWeight: 700,
                textDecoration: 'none',
                fontSize: '14px',
              }}>
                Browse Funds →
              </Link>
            </div>
          )}

          {user && !loading && wishlist.length > 0 && (
            <div style={{ display: 'grid', gap: '16px' }}>
              {wishlist.map(item => (
                <div key={item.id} style={{
                  background: '#0F1E35',
                  border: '1px solid #1A2D4A',
                  borderRadius: '12px',
                  padding: '24px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}>
                  <div>
                    <div style={{
                      color: '#C5A059',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '1.5px',
                      textTransform: 'uppercase',
                      marginBottom: '6px',
                    }}>
                      SAVED FUND
                    </div>
                    <div style={{
                      color: '#F0EDE6',
                      fontSize: '20px',
                      fontWeight: 600,
                      lineHeight: 1.3,
                    }}>
                      {item.fund_name}
                    </div>
                  </div>
                  <Link
                    href={`/fund/${item.fund_id}`}
                    style={{
                      background: '#C5A059',
                      color: '#060E1F',
                      padding: '12px 24px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      fontSize: '14px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    View Fund →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </main>

        <footer style={{
          borderTop: '1px solid #1E3358',
          padding: '32px 24px',
          textAlign: 'center',
          color: '#8A9BBB',
          fontSize: '14px',
          background: '#060E1F',
        }}>
          <p>NAV data sourced from AMFI. For informational purposes only.</p>
          <p style={{ marginTop: '8px' }}>
            © 2025 Thefynprint ·{' '}
            <a href="https://thefynprint.com" style={{ color: '#C5A059' }}>thefynprint.com</a>
          </p>
        </footer>
      </div>
    </>
  )
}
