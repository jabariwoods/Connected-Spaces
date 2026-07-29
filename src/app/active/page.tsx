'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Image from 'next/image'

interface SessionData {
  id: string
  venueName: string
  packageName: string
  amount: string
  status: string
  startedAt: string
  expiresAt: string
}

function ActiveContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const sessionId = searchParams.get('sessionId') || ''
  const [session, setSession] = useState<SessionData | null>(null)
  const [now, setNow] = useState(Date.now())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (sessionId) {
      // Specific session by ID
      fetch(`/api/sessions?sessionId=${sessionId}`)
        .then(r => r.json())
        .then(data => {
          if (data.success && data.session) {
            setSession(mapSession(data.session))
          } else {
            setError(data.error || 'Session not found')
          }
        })
        .catch(() => setError('Failed to load session'))
        .finally(() => setLoading(false))
    } else {
      // Find latest active session for current user
      try {
        const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
        const phone = user?.phone || ''
        if (!phone) { setError('Not logged in'); setLoading(false); return }

        fetch(`/api/sessions`)
          .then(r => r.json())
          .then(data => {
            if (!data.success) { setError('Failed to load sessions'); setLoading(false); return }
            const sessions = (data.sessions || [])
              .filter((s: any) => s.phone === phone)
              .sort((a: any, b: any) => new Date(b.createdAt || b.startedAt).getTime() - new Date(a.createdAt || a.startedAt).getTime())
            const active = sessions.find((s: any) => s.status === 'active' || s.status === 'pending')
            if (active) {
              setSession(mapSession(active))
            } else {
              setError('No active session found')
            }
          })
          .catch(() => setError('Failed to load sessions'))
          .finally(() => setLoading(false))
      } catch { setError('Not logged in'); setLoading(false) }
    }
  }, [sessionId])

  function mapSession(s: any): SessionData {
    return {
      id: s.id,
      venueName: s.venueName || 'T Connect Office',
      packageName: s.packageName || 'Free Trial',
      amount: s.amount === 0 || s.amount === '0' ? 'Free' : `M${s.amount}`,
      status: s.status || 'active',
      startedAt: s.startedAt,
      expiresAt: s.expiresAt,
    }
  }

  useEffect(() => {
    if (!session) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [session])

  // Calculate time left from expiresAt
  const timeLeft = session
    ? Math.max(0, Math.floor((new Date(session.expiresAt).getTime() - now) / 1000))
    : 0

  const totalDuration = session
    ? Math.floor((new Date(session.expiresAt).getTime() - new Date(session.startedAt).getTime()) / 1000)
    : 3600

  const progress = totalDuration > 0 ? ((totalDuration - timeLeft) / totalDuration) * 100 : 0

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
      <div className="absolute inset-0 bg-midnight-900/60 pointer-events-none" aria-hidden="true" />
      <div className="hero-overlay fixed inset-0 z-0" aria-hidden="true" />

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
        <div className="animate-fade-up animate-fade-up-1 flex items-start gap-4">
          <button
            onClick={() => router.push('/packages')}
            className="text-white/50 hover:text-warm-amber text-xs uppercase tracking-widest transition-colors mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Packages
          </button>
          <button
            onClick={() => router.push('/account')}
            className="text-white/50 hover:text-warm-amber text-xs uppercase tracking-widest transition-colors mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Account
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 px-6 pt-8 pb-12 md:px-10 flex flex-col">
        <div className="max-w-sm mx-auto w-full flex-1 flex flex-col justify-center">
          
          {error ? (
            <div className="glass-card-dark p-6 animate-fade-up animate-fade-up-2 text-center">
              <h1 className="text-xl font-bold text-white uppercase tracking-wide mb-4">
                No Active Session
              </h1>
              <p className="text-white/60 text-sm mb-6">{error === 'No active session found' ? 'You don\'t have an active session right now.' : error}</p>
              <button
                onClick={() => router.push('/packages')}
                className="w-full py-4 bg-warm-amber text-midnight-900 font-bold rounded-xl uppercase tracking-widest text-sm mb-3"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Buy Access
              </button>
              <button
                onClick={() => router.push('/account')}
                className="w-full py-3 text-xs text-white/50 hover:text-white uppercase tracking-widest transition-colors"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                My Account
              </button>
            </div>
          ) : (
            <>
              <div className="mb-8 text-center animate-fade-up animate-fade-up-2">
                <h1 
                  className="text-3xl font-bold text-white uppercase tracking-wide" 
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Active Session
                </h1>
                <span className="hero-rule mx-auto mt-3 mb-2" aria-hidden="true" />
                <p className="text-white/60 text-sm">You Are Connected to Starlink.</p>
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
                {session && (
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between py-2 border-b border-white/10">
                      <span className="text-white/50">Venue</span>
                      <span className="text-white font-medium">{session.venueName}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-white/10">
                      <span className="text-white/50">Package</span>
                      <span className="text-white font-medium">{session.packageName}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-white/50">Paid</span>
                      <span className="text-white font-medium">{session.amount}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="animate-fade-up animate-fade-up-4 mt-6">
                <button
                  onClick={() => router.push(`/packages`)}
                  className="w-full py-4 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow active:scale-[0.98] transition-all shadow-lg shadow-warm-amber/20 uppercase tracking-widest text-sm"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Extend Session
                </button>
              </div>

              <p className="text-center text-xs text-white/30 mt-6 animate-fade-up animate-fade-up-5">
                Your session auto-ends when the timer reaches zero.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default function ActivePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-midnight-900">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-warm-amber border-t-transparent" />
      </div>
    }>
      <ActiveContent />
    </Suspense>
  )
}