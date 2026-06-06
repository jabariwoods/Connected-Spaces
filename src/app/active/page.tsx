'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'

export default function ActivePage() {
  const [session, setSession] = useState({
    duration: 3600,
    elapsed: 0,
    venue: 'Coffee & Co.',
    ip: '10.0.0.42',
  })

  const timeLeft = Math.max(0, session.duration - session.elapsed)
  const progress = (session.elapsed / session.duration) * 100

  useEffect(() => {
    const timer = setInterval(() => {
      setSession((prev) => ({ ...prev, elapsed: prev.elapsed + 1 }))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div 
      className="min-h-screen flex flex-col bg-midnight-900 relative"
      style={{
        backgroundImage: 'url(/packages-bg.webp)',
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed'
      }}
    >
      {/* Overlay for legibility */}
      <div className="absolute inset-0 bg-midnight-900/60 pointer-events-none" aria-hidden="true" />
      <div className="hero-overlay fixed inset-0 z-0" aria-hidden="true" />

      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <header className="relative z-10 flex items-start justify-between px-6 pt-6 md:px-10 md:pt-8">
        <div className="animate-fade-up animate-fade-up-1">
          <Image
            src="/Tconnect_white.avif"
            alt="T-Connect logo"
            width={120}
            height={38}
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

      {/* ── Main Content ────────────────────────────────────────────── */}
      <main className="relative z-10 flex-1 px-6 pt-8 pb-12 md:px-10 flex flex-col">
        <div className="max-w-sm mx-auto w-full flex-1 flex flex-col justify-center">
          
          <div className="mb-8 text-center animate-fade-up animate-fade-up-2">
            <h1 
              className="text-3xl font-bold text-white uppercase tracking-wide" 
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Active Session
            </h1>
            <span className="hero-rule mx-auto mt-3 mb-2" aria-hidden="true" />
            <p className="text-white/60 text-sm">You are connected to the internet.</p>
          </div>

          <div className="glass-card-dark p-6 animate-fade-up animate-fade-up-3">
            {/* Status */}
            <div className="flex items-center gap-2 mb-6">
              <div className="w-2.5 h-2.5 bg-success rounded-full animate-pulse shadow-[0_0_8px_rgba(22,163,74,0.6)]" />
              <span className="text-sm font-bold text-success uppercase tracking-widest">Connected</span>
            </div>

            {/* Timer */}
            <div className="text-center mb-6">
              <p className="text-5xl font-bold text-white tracking-wider font-mono drop-shadow-md">
                {formatTime(timeLeft)}
              </p>
              <p className="text-xs text-white/50 mt-2 uppercase tracking-widest">remaining</p>
            </div>

            {/* Progress bar */}
            <div className="bg-white/10 rounded-full h-2 overflow-hidden mb-8 border border-white/5">
              <div
                className="bg-warm-amber h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(245,158,11,0.5)]"
                style={{ width: `${100 - progress}%` }}
              />
            </div>

            {/* Session details */}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-white/10">
                <span className="text-white/50">Venue</span>
                <span className="text-white font-medium">{session.venue}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/10">
                <span className="text-white/50">IP Address</span>
                <span className="text-white font-mono text-xs">{session.ip}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-white/50">Paid</span>
                <span className="text-white font-medium">Already paid</span>
              </div>
            </div>
          </div>

          {/* Extend button */}
          <div className="animate-fade-up animate-fade-up-4 mt-6">
            <button
              className="w-full py-4 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow active:scale-[0.98] transition-all shadow-lg shadow-warm-amber/20 uppercase tracking-widest text-sm"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Extend Session
            </button>
          </div>

          <p className="text-center text-xs text-white/30 mt-6 animate-fade-up animate-fade-up-5">
            Your session auto-ends when the timer reaches zero.
          </p>
        </div>
      </main>
    </div>
  )
}