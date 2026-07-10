'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

export default function LandingPage() {
  const router = useRouter()

  // ponytail: if user has a session, skip the landing page
  useEffect(() => {
    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      if (user?.phone) router.replace('/account')
    } catch { /* sessionStorage not available */ }
  }, [router])
  return (
    <div className="bg-midnight-900">

      {/* ── HERO ────────────────────────────────────────────────────────── */}
      <section
        className="hero-section"
        style={{ '--hero-bg-image': 'url(/hero-bg.webp)' } as React.CSSProperties}
        aria-label="Hero"
      >
        {/* Overlays */}
        <div className="hero-overlay" aria-hidden="true" />
        <div className="hero-bottom-fade" aria-hidden="true" />

        {/* ── Top bar ─────────────────────────────────────────────────── */}
        <header className="relative z-10 flex items-start justify-between px-6 pt-6 md:px-10 md:pt-8">
          {/* Logo — left */}
          <div className="animate-fade-up animate-fade-up-1">
            <Image
              src="/Tconnect_white.avif"
              alt="T-Connect logo"
              width={140}
              height={44}
              priority
              className="object-contain"
              style={{ height: 'auto' }}
            />
          </div>

          {/* Partner badge — right */}
          <div className="animate-fade-up animate-fade-up-1 text-right hidden sm:block">
            <p
              className="text-white font-bold text-sm tracking-widest uppercase leading-none"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Starlink
            </p>
            <p className="text-white/50 text-[10px] tracking-wider uppercase mt-0.5">
              Authorised Reseller
            </p>
          </div>
        </header>

        {/* ── Hero content ────────────────────────────────────────────── */}
        <div className="relative z-10 flex-1 flex flex-col justify-center px-6 pt-8 pb-24 md:px-10 md:pb-32">
          <div className="max-w-xl">

            {/* Headline */}
            <h1
              className="animate-fade-up animate-fade-up-2 text-white font-bold leading-[0.95] uppercase"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.8rem, 7vw, 5.5rem)',
                letterSpacing: '-0.01em',
              }}
            >
              Your Internet
              <br />
              <span className="text-warm-amber">Is Your Income</span>
            </h1>

            {/* Amber accent rule */}
            <span className="hero-rule animate-fade-up animate-fade-up-3" aria-hidden="true" />

            {/* Sub-copy */}
            <p
              className="animate-fade-up animate-fade-up-3 text-white/70 text-base md:text-lg leading-relaxed mb-10 max-w-sm"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              Connect at hotspots across Lesotho. Work, trade, study, and earn — no contracts, just your phone.
            </p>

            {/* CTA buttons */}
            <div className="animate-fade-up animate-fade-up-4 flex flex-wrap gap-3 items-center">
              <Link
                id="cta-free-access"
                href="/login"
                className="btn-ghost-hero btn-ghost-hero-primary"
              >
                Free Access
              </Link>
              <Link
                id="cta-paid-access"
                href="/packages"
                className="btn-ghost-hero"
              >
                Paid Access
              </Link>
            </div>

            <p
              className="animate-fade-up animate-fade-up-5 text-white/40 text-xs mt-5 tracking-wide"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              Free to check. Pay only if you connect.
            </p>
          </div>
        </div>

        {/* ── Bottom tagline ───────────────────────────────────────────── */}
        <div className="relative z-10 px-6 pb-8 md:px-10 md:pb-10 animate-fade-up animate-fade-up-6">
          <div className="inline-block border-l-2 border-warm-amber pl-4">
            <p
              className="text-white/80 font-bold text-base uppercase tracking-widest leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              What do you
            </p>
            <p
              className="text-warm-amber font-bold text-base uppercase tracking-widest leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Connect for?
            </p>
          </div>
        </div>
      </section>

      {/* ── BELOW FOLD — Stats + How it works ───────────────────────────── */}
      <section
        className="bg-midnight-900 px-6 pt-16 pb-20 md:px-10"
        aria-label="How it works"
      >
        <div className="max-w-lg mx-auto space-y-6">

          {/* Stats */}
          <div className="glass-card-dark p-5 animate-fade-up animate-fade-up-1">
            <div className="grid grid-cols-3 divide-x divide-white/8">
              {[
                { value: '50+',  label: 'Venues' },
                { value: '2K+',  label: 'Daily Users' },
                { value: '99%',  label: 'Uptime' },
              ].map((stat, i) => (
                <div key={i} className="text-center">
                  <p
                    className="text-lg font-bold text-warm-amber"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {stat.value}
                  </p>
                  <p className="text-xs text-white/40 mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* How it works */}
          <div className="glass-card-dark p-6">
            <h2
              className="text-xs font-semibold text-white/40 mb-6 uppercase tracking-widest"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              How it works
            </h2>
            <div className="space-y-5">
              {[
                { step: '1', title: 'Join the network',      desc: 'Connect to the T Connect WiFi at any venue near you' },
                { step: '2', title: 'Verify with your phone', desc: 'Enter your number, get a code in seconds' },
                { step: '3', title: 'Pick a package & pay',  desc: 'From 1 hour to a month. Pay with M-Pesa.' },
                { step: '4', title: "You're online",          desc: 'Instant internet. No contracts, no hassle.' },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
                    style={{
                      fontFamily: 'var(--font-display)',
                      background: 'rgba(245,158,11,0.12)',
                      border: '1px solid rgba(245,158,11,0.30)',
                      color: 'var(--color-warm-amber)',
                    }}
                  >
                    {item.step}
                  </div>
                  <div className="pt-0.5">
                    <p className="text-sm font-medium text-white/90">{item.title}</p>
                    <p className="text-xs text-white/40 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-white/25 pt-2">
            Having trouble? Ask the venue staff for assistance.
          </p>
        </div>
      </section>

    </div>
  )
}