// pages/_app.js
import '../styles/globals.css'
import Head from 'next/head'
import dynamic from 'next/dynamic'

// These three components all touch localStorage / window — must be
// loaded client-side only. `ssr: false` prevents a silent server
// crash that would stop the 25-second timer from ever starting.
const LeadCaptureModal = dynamic(
  () => import('../components/LeadCaptureModal'),
  { ssr: false }
)
const UserSidebar = dynamic(
  () => import('../components/UserSidebar'),
  { ssr: false }
)
const MicroToast = dynamic(
  () => import('../components/MicroToast'),
  { ssr: false }
)

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <title>GIFT City Fund Tracker — Track Offshore Funds in Real Time</title>
        <meta name="description" content="Track GIFT City mutual funds and offshore investments with real-time NAV updates, historical charts, and personalised watchlists." />
      </Head>

      <main className="min-h-screen" style={{ backgroundColor: '#060E1F' }}>
        <Component {...pageProps} />
      </main>

      {/* Global client-only overlays */}
      <LeadCaptureModal />
      <UserSidebar />
      <MicroToast />
    </>
  )
}