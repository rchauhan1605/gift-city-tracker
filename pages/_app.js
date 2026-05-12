// pages/_app.js
import '../styles/globals.css'
import Head from 'next/head'
import LeadCaptureModal from '../components/LeadCaptureModal'
import UserSidebar from '../components/UserSidebar'
import MicroToast from '../components/MicroToast'

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <title>GIFT City Fund Tracker | real-time investment tracking</title>
        <meta name="description" content="Track your GIFT City mutual funds and offshore investments with real-time NAV updates and historical performance charts." />
      </Head>
      
      <main className="min-h-screen bg-[#060E1F]">
        <Component {...pageProps} />
      </main>
      
      <LeadCaptureModal />
      <UserSidebar />
      <MicroToast />
    </>
  )
}