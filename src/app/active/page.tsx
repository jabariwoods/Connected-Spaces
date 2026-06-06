'use client'

import { useState, useEffect } from 'react'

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
    <div className="min-h-screen flex flex-col bg-warm-50 relative overflow-hidden">
      {/* Ambient glow */}
      <div className="ambient-glow w-[500px] h-[500px] bg-warm-amber -top-32 -right-24" />
      <div className="ambient-glow w-[300px] h-[300px] bg-success bottom-0 left-0" />

      {/* Header */}
      <header className="relative z-10 px-6 pt-16 pb-24">
        <div className="max-w-md mx-auto text-center">
          <div className="w-12 h-12 bg-warm-amber-light rounded-xl flex items-center justify-center mx-auto mb-4 border border-warm-amber-border">
            <svg className="w-6 h-6 text-warm-amber" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.858 15.355-5.858 21.213 0" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-navy-900" style={{ fontFamily: 'var(--font-display)' }}>
            Active Session
          </h1>
          <p className="text-text-muted text-sm mt-1">{session.venue}</p>
        </div>
      </header>

      {/* Card */}
      <main className="relative z-10 flex-1 px-6 -mt-16">
        <div className="max-w-sm mx-auto">
          <div className="bg-white/80 backdrop-blur-xl border border-warm-200 rounded-2xl p-6 shadow-sm">
            {/* Status */}
            <div className="flex items-center gap-2 mb-6">
              <div className="w-2.5 h-2.5 bg-success rounded-full animate-pulse" />
              <span className="text-sm font-medium text-success">Connected</span>
            </div>

            {/* Timer */}
            <div className="text-center mb-6">
              <p className="text-5xl font-bold text-navy-900 tracking-wider font-mono">
                {formatTime(timeLeft)}
              </p>
              <p className="text-xs text-text-muted mt-2">remaining</p>
            </div>

            {/* Progress bar */}
            <div className="bg-warm-200 rounded-full h-2 overflow-hidden mb-6">
              <div
                className="bg-warm-amber h-full rounded-full transition-all duration-1000 shadow-sm shadow-warm-amber/30"
                style={{ width: `${100 - progress}%` }}
              />
            </div>

            {/* Session details */}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-warm-200">
                <span className="text-text-muted">Venue</span>
                <span className="text-text-primary font-medium">{session.venue}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-warm-200">
                <span className="text-text-muted">IP Address</span>
                <span className="text-text-primary font-mono text-xs">{session.ip}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-text-muted">Paid</span>
                <span className="text-text-primary font-medium">Already paid</span>
              </div>
            </div>
          </div>

          {/* Extend button */}
          <button
            className="w-full mt-4 py-3.5 bg-warm-amber text-white font-bold rounded-xl hover:bg-amber-600 active:scale-[0.98] transition-all shadow-lg shadow-warm-amber/20 mb-4"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Extend Session
          </button>

          <p className="text-center text-xs text-text-muted mb-8">
            Your session auto-ends when the timer reaches zero.
          </p>
        </div>
      </main>
    </div>
  )
}