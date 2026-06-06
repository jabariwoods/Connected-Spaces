'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

function SuccessContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const sessionId = searchParams.get('sessionId') || ''
  const duration = parseInt(searchParams.get('duration') || '3600')
  const isFree = searchParams.get('isFree') === 'true'
  const amount = searchParams.get('amount') || '0'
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
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-warm-50 relative overflow-hidden">
      {/* Ambient glow */}
      <div className="ambient-glow w-[600px] h-[600px] bg-success -top-32 -right-24" />
      <div className="ambient-glow w-[400px] h-[400px] bg-warm-amber bottom-0 -left-32" />

      <div className="max-w-sm w-full text-center relative z-10">
        {/* Success icon */}
        <div className="w-16 h-16 bg-success-bg rounded-full flex items-center justify-center mx-auto mb-6 border border-success-border">
          <svg className="w-8 h-8 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-navy-900 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
          You&apos;re connected
        </h1>
        <p className="text-text-secondary text-sm mb-6">
          Your internet session is active
        </p>

        {/* Session info card */}
        <div className="bg-white/80 backdrop-blur-xl border border-warm-200 rounded-2xl p-5 mb-6 text-left shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
            <span className="text-sm font-medium text-success">Connected</span>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-text-muted">Session</span>
              <span className="text-text-primary font-mono text-xs">{sessionId.slice(0, 16)}...</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Duration</span>
              <span className="text-text-primary font-bold font-mono">{formatTime(timeLeft)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted">Paid</span>
              <span className="text-text-primary font-bold">{isFree ? 'Free trial' : `R${amount}`}</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-4 bg-warm-200 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-success h-full rounded-full transition-all duration-1000"
              style={{ width: `${(timeLeft / duration) * 100}%` }}
            />
          </div>
        </div>

        <Link
          href="/active"
          className="block w-full py-3.5 bg-warm-amber text-white font-bold rounded-xl hover:bg-amber-600 active:scale-[0.98] transition-all shadow-lg shadow-warm-amber/20 mb-3"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          View Session Details
        </Link>

        <p className="text-xs text-text-muted">
          Close this page anytime. Your session stays active.
        </p>
      </div>
    </div>
  )
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-warm-50">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-warm-amber border-t-transparent" />
      </div>
    }>
      <SuccessContent />
    </Suspense>
  )
}