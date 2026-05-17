// pages/watchlist.js
import Head from 'next/head';
import dynamic from 'next/dynamic';
import Header from '../components/Header';

// Dynamically import the dashboard with ssr: false to prevent hydration errors
// since it relies extensively on localStorage/session reading
const WatchlistDashboard = dynamic(
  () => import('../components/WatchlistDashboard'),
  { ssr: false }
);

export default function WatchlistPage() {
  const title = 'GIFT City Outbound Fund Tracker | Personalized Watchlist Dashboard';
  const description = 'Access your personal international fund watchlist. View real-time NAV sparkline charts, performance summaries, and 4x daily market sector reports.';

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link rel="canonical" href="https://gift-city-tracker.vercel.app/watchlist" />
      </Head>

      <div style={{ background: '#060E1F', minHeight: '100vh', paddingTop: '80px' }}>
        <Header />
        
        <main>
          <WatchlistDashboard />
        </main>

        {/* Footer */}
        <footer className="border-t py-8 px-6 text-center" style={{ borderColor: '#1E3358', color: '#8A9BBB', fontSize: '15px', background: '#060E1F' }}>
          <p>NAV data sourced from AMFI. Curated financial intelligence updates are for informational purposes only.</p>
          <p className="mt-2">© 2025 Thefynprint · <a href="https://thefynprint.com" style={{ color: '#C5A059' }}>thefynprint.com</a></p>
        </footer>
      </div>
    </>
  );
}
