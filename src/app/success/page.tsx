'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

function SuccessContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const sessionId = searchParams.get('sessionId') || ''
  const duration = parseInt(searchParams.get('duration') || '3600')
  const isFree = searchParams.get('isFree') === 'true'
  const amount = searchParams.get('amount') || '0'
  const paymentMethod = searchParams.get('paymentMethod') || ''
  const transactionId = searchParams.get('transactionId') || ''
  const returnStatus = searchParams.get('status') || 'success'
  const [timeLeft, setTimeLeft] = useState(duration)

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    if (h > 0) return `${h}h ${m}m ${s}s`
    return `${m}m ${s}s`
  }

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center bg-midnight-900 relative"
      style={{
        backgroundImage: 'url(/packages-bg.webp)',
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed'
      }}
    >
      {/* Overlays for legibility */}
      <div className="absolute inset-0 bg-midnight-900/60 pointer-events-none" aria-hidden="true" />
      <div className="hero-overlay fixed inset-0 z-0" aria-hidden="true" />

      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <header className="absolute top-0 left-0 right-0 z-10 flex items-start justify-between px-6 pt-6 md:px-10 md:pt-8">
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
      <main className="relative z-10 w-full px-6 flex flex-col items-center pt-16">
        <div className="max-w-sm w-full text-center">
          
          <div className="animate-fade-up animate-fade-up-2">
            {/* Success icon */}
            <div className="w-20 h-20 bg-[#16a34a]/20 rounded-full flex items-center justify-center mx-auto mb-8 border border-[#16a34a]/50 shadow-[0_0_20px_rgba(22,163,74,0.3)]">
              <svg className="w-10 h-10 text-[#16a34a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <h1 
              className="text-3xl font-bold text-white uppercase tracking-wide mb-2" 
              style={{ fontFamily: 'var(--font-display)' }}
            >
              You're Connected
            </h1>
            <p className="text-white/60 text-sm mb-8">
              Your internet session is now active
            </p>
          </div>

          {/* Session info card */}
          <div className="glass-card-dark p-6 mb-8 text-left shadow-2xl animate-fade-up animate-fade-up-3">
            <div className="flex items-center gap-2 mb-5 pb-4 border-b border-white/10">
              <div className="w-2.5 h-2.5 bg-success rounded-full animate-pulse shadow-[0_0_8px_rgba(22,163,74,0.6)]" />
              <span className="text-sm font-bold text-success uppercase tracking-widest">Connected</span>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-white/50">Session</span>
                <span className="text-white font-mono text-xs">{sessionId.slice(0, 16)}...</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Duration</span>
                <span className="text-white font-bold font-mono">{formatTime(timeLeft)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">Paid</span>
                <span className="text-white font-bold text-warm-amber">{isFree ? 'Free trial' : `M${amount}`}</span>
              </div>
              {paymentMethod && (
                <div className="flex justify-between">
                  <span className="text-white/50">Method</span>
                  <span className="text-white font-medium capitalize">{paymentMethod}</span>
                </div>
              )}
              {transactionId && (
                <div className="flex justify-between">
                  <span className="text-white/50">Transaction</span>
                  <span className="text-white font-mono text-xs">{transactionId}</span>
                </div>
              )}
            </div>

            {/* Progress bar */}
            <div className="mt-6 bg-white/10 rounded-full h-1.5 overflow-hidden border border-white/5">
              <div
                className="bg-success h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(22,163,74,0.5)]"
                style={{ width: `${(timeLeft / duration) * 100}%` }}
              />
            </div>
          </div>

          <div className="animate-fade-up animate-fade-up-4">
            <Link
              href={`/active?sessionId=${sessionId}`}
              className="block w-full py-4 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow active:scale-[0.98] transition-all shadow-lg shadow-warm-amber/20 mb-4 uppercase tracking-widest text-sm"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              View Session Details
            </Link>
          </div>

          <p className="text-xs text-white/30 animate-fade-up animate-fade-up-5 mt-4">
            Close this page anytime. Your session stays active.
          </p>
        </div>
      </main>
    </div>
  )
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-midnight-900">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-warm-amber border-t-transparent" />
      </div>
    }>
      <SuccessContent />
    </Suspense>
  )
}