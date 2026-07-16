'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

interface Package {
  id: string
  name: string
  duration: number
  price: number
  speed: string
  popular: boolean
  isFree: boolean
}

export default function PackagesPage() {
  const [packages, setPackages] = useState<Package[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [activating, setActivating] = useState(false)
  const [error, setError] = useState('')
  const [balance, setBalance] = useState<number | null>(null)
  const [venueSlug, setVenueSlug] = useState('')
  const [venueName, setVenueName] = useState('')
  const router = useRouter()
  const [clientMac, setClientMac] = useState<string>('')

  // ponytail: must be logged in to see packages
  useEffect(() => {
    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      if (!user?.phone) router.replace('/login')
    } catch { router.replace('/login') }
  }, [router])

  // ponytail: fetch balance to show available credit
  useEffect(() => {
    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      const phone = user?.phone || ''
      if (phone) {
        fetch(`/api/users/balance?phone=${encodeURIComponent(phone)}`)
          .then(r => r.json())
          .then(data => { if (data.success) setBalance(data.balance) })
          .catch(() => {})
      }
    } catch {}
  }, [])

  // Capture MAC address from hotspot redirect URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const mac = params.get('mac') || sessionStorage.getItem('tconnect_mac') || ''
    if (mac) {
      setClientMac(mac)
      sessionStorage.setItem('tconnect_mac', mac)
    }
  }, [])

  // Capture venue from sessionStorage (set by login page from URL)
  useEffect(() => {
    const slug = sessionStorage.getItem('tconnect_venue') || ''
    setVenueSlug(slug)
  }, [])

  useEffect(() => {
    const apiUrl = venueSlug ? `/api/packages?venue=${venueSlug}` : '/api/packages'
    fetch(apiUrl)
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setPackages(data.packages)
          if (data.venueName) setVenueName(data.venueName)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [venueSlug])

  const handleContinue = async () => {
    if (!selected) return
    const pkg = packages.find(p => p.id === selected)
    if (!pkg) return

    // If it's a free package, activate directly — skip payment
    if (pkg.isFree) {
      setActivating(true)
      setError('')

      try {
        const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
        const phone = user?.phone || ''

        const res = await fetch('/api/sessions/start-free', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone,
            packageId: pkg.id,
            duration: pkg.duration,
            deviceMac: clientMac || sessionStorage.getItem('tconnect_mac') || 'auto',
            venueSlug: sessionStorage.getItem('tconnect_venue') || undefined,
          }),
        })

        const data = await res.json()

        if (data.success) {
          router.push(`/success?sessionId=${data.session.id}&duration=${pkg.duration}&amount=0&isFree=true`)
        } else {
          setError(data.error || 'Failed to start session')
        }
      } catch {
        setError('Connection error. Please try again.')
      } finally {
        setActivating(false)
      }

      return
    }

    // Paid package — go to payment page
    router.push(`/payment?packageId=${pkg.id}&price=${pkg.price}&name=${encodeURIComponent(pkg.name)}&duration=${pkg.duration}`)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-midnight-900">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-warm-amber border-t-transparent" />
      </div>
    )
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
      {/* Overlay to ensure legibility of text/cards against the background image */}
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
        <div className="animate-fade-up animate-fade-up-1 flex items-start gap-4">
          <button
            onClick={() => router.push('/active')}
            className="text-white/50 hover:text-warm-amber text-xs uppercase tracking-widest transition-colors mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Active
          </button>
          <button
            onClick={() => router.push('/account')}
            className="text-white/50 hover:text-warm-amber text-xs uppercase tracking-widest transition-colors mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Account
          </button>
          <div className="text-right hidden sm:block">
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
        </div>
      </header>

      {/* ── Main Content ────────────────────────────────────────────── */}
      <main className="relative z-10 flex-1 px-6 pt-8 pb-12 md:px-10 flex flex-col">
        <div className="max-w-md mx-auto w-full flex-1 flex flex-col justify-center">
          
          <div className="mb-8 animate-fade-up animate-fade-up-2">
            <h1 
              className="text-4xl md:text-5xl font-bold text-white uppercase leading-[1.05]" 
              style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.01em' }}
            >
              {venueName ? venueName : <>Choose<br /><span className="text-warm-amber">Access</span></>}
            </h1>
            <span className="hero-rule mt-4 mb-3" aria-hidden="true" />
            <p className="text-white/70 text-base" style={{ fontFamily: 'var(--font-body)' }}>
              {venueName ? 'Select a package for this venue.' : 'Select an internet package to continue.'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 text-red-200 text-sm rounded-xl backdrop-blur-md">
              {error}
            </div>
          )}

          {balance !== null && balance > 0 && (
            <div className="glass-card-dark p-3 mb-4 flex items-center justify-between animate-fade-up animate-fade-up-2">
              <span className="text-xs text-white/50 uppercase tracking-widest">Credit</span>
              <span className="text-lg font-bold text-warm-amber" style={{ fontFamily: 'var(--font-display)' }}>
                R{balance.toFixed(2)}
              </span>
            </div>
          )}

          <div className={`space-y-3 mb-8 animate-fade-up animate-fade-up-3`}>
            {packages.length === 0 && !loading ? (
              <div className="glass-card-dark p-6 text-center">
                <p className="text-white/60 text-sm mb-4">
                  {venueName 
                    ? `${venueName} offers free access — no packages needed.` 
                    : 'No packages available for this venue.'}
                </p>
                {venueName && (
                  <button
                    onClick={async () => {
                      setActivating(true)
                      try {
                        const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
                        const res = await fetch('/api/sessions/start-free', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            phone: user?.phone || '',
                            deviceMac: clientMac || sessionStorage.getItem('tconnect_mac') || 'auto',
                            venueSlug: sessionStorage.getItem('tconnect_venue') || undefined,
                            duration: 1800,
                          }),
                        })
                        const data = await res.json()
                        if (data.success) {
                          router.push(`/success?sessionId=${data.session.id}&duration=1800&amount=0&isFree=true`)
                        } else {
                          setError(data.error || 'Failed')
                        }
                      } catch { setError('Connection error') }
                      finally { setActivating(false) }
                    }}
                    disabled={activating}
                    className="py-3 px-6 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow transition-all disabled:opacity-50 uppercase tracking-widest text-sm"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activating ? 'Connecting...' : 'Connect Now — Free'}
                  </button>
                )}
              </div>
            ) : (
              packages.map((pkg) => (
              <button
                key={pkg.id}
                onClick={() => setSelected(pkg.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all glass-card-dark ${
                  selected === pkg.id
                    ? 'border-warm-amber shadow-[0_0_15px_rgba(245,158,11,0.2)] bg-white/10'
                    : 'border-white/10 hover:border-white/30 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {selected === pkg.id ? (
                      <div className="w-5 h-5 bg-warm-amber rounded-full flex items-center justify-center shadow-sm shadow-warm-amber/30 shrink-0">
                        <svg className="w-3 h-3 text-midnight-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-white/30 shrink-0" />
                    )}
                    <div>
                      <span className="font-semibold text-white">{pkg.name}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-white/60">{pkg.speed}</span>
                        <span className="text-xs text-white/40">·</span>
                        <span className="text-xs text-white/60">
                          {pkg.duration >= 86400
                            ? `${Math.floor(pkg.duration / 86400)} day${pkg.duration >= 172800 ? 's' : ''}`
                            : `${Math.floor(pkg.duration / 3600)} hour${pkg.duration >= 7200 ? 's' : ''}`}
                        </span>
                        {pkg.isFree && (
                          <>
                            <span className="text-xs text-white/40">·</span>
                            <span className="text-xs font-semibold text-success">Free</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="text-xl font-bold text-warm-amber" style={{ fontFamily: 'var(--font-display)' }}>
                    {pkg.isFree ? 'Free' : `R${pkg.price}`}
                  </span>
                </div>
                {pkg.popular && (
                  <div className="mt-3 pl-8">
                    <span className="inline-block text-[10px] font-bold text-midnight-900 bg-warm-amber px-2 py-0.5 rounded-sm uppercase tracking-widest">
                      Best Value
                    </span>
                  </div>
                )}
              </button>
            ))
            )}
          </div>

          <div className="animate-fade-up animate-fade-up-4">
            <button
              onClick={activating ? undefined : handleContinue}
              disabled={!selected || activating}
              className="w-full py-4 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 shadow-lg shadow-warm-amber/20 uppercase tracking-widest text-sm"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {activating
                ? 'Activating...'
                : packages.find(p => p.id === selected)?.isFree
                  ? 'Connect Now — Free'
                  : 'Continue to Payment'}
            </button>
          </div>
          
        </div>
      </main>
    </div>
  )
}
