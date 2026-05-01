import Link from 'next/link'
import { useState } from 'react'

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)

  const navLinks = [
    { href: '/', label: 'All Funds' },
    { href: '/?status=open', label: 'Open Funds' },
    { href: '/?status=nfo', label: 'New NFOs 🔥' },
    { href: '/compare', label: 'Compare' },
    { href: '/glossary', label: 'Glossary' },
  ]

  return (
    <header className="border-b" style={{ background: '#0B1628', borderColor: '#1E3358' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link href="https://thefynprint.com" className="flex items-center gap-3">
          <div className="font-serif font-semibold tracking-wide" style={{ color: '#C9A84C', fontSize: '24px' }}>
            thefynprint
          </div>
          <span className="border-l pl-3 hidden sm:block" style={{ color: '#8A9BBB', borderColor: '#1E3358', fontSize: '15px' }}>
            GIFT City Fund Tracker
          </span>
        </Link>

        {/* Desktop CTA */}
        <a
          href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:inline-flex items-center gap-2 rounded-lg font-semibold transition-colors hover:opacity-90"
          style={{ background: '#C9A84C', color: '#060E1F', padding: '12px 24px', fontSize: '15px', minHeight: '48px' }}
        >
          Get Free Consultation
        </a>

        {/* Mobile hamburger */}
        <button
          className="sm:hidden flex items-center justify-center"
          style={{ width: '48px', height: '48px', color: '#F0EDE6' }}
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {mobileOpen ? (
              <path d="M6 6l12 12M6 18L18 6" />
            ) : (
              <path d="M3 6h18M3 12h18M3 18h18" />
            )}
          </svg>
        </button>
      </div>

      {/* Sub nav — desktop */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 hidden sm:flex gap-6 overflow-x-auto" style={{ color: '#8A9BBB' }}>
        {navLinks.map(link => (
          <Link
            key={link.href}
            href={link.href}
            className="hover:text-white whitespace-nowrap transition-colors"
            style={{ fontSize: '15px', minHeight: '40px', display: 'inline-flex', alignItems: 'center' }}
          >
            {link.label}
          </Link>
        ))}
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="sm:hidden border-t px-4 py-4 space-y-1" style={{ borderColor: '#1E3358', background: '#0B1628' }}>
          {navLinks.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className="block rounded-lg transition-colors"
              style={{ color: '#F0EDE6', fontSize: '16px', padding: '14px 16px', minHeight: '48px' }}
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <a
            href="https://thefynprint.com/login?returnUrl=%2Fassistance-flow%2Fglobal-investment"
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-lg font-semibold text-center mt-3"
            style={{ background: '#C9A84C', color: '#060E1F', padding: '14px 16px', fontSize: '16px', minHeight: '48px' }}
          >
            Get Free Consultation
          </a>
        </div>
      )}
    </header>
  )
}