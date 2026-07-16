'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [venueName, setVenueName] = useState('')
  const [venueSlug, setVenueSlug] = useState('')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const slug = params.get('venue') || sessionStorage.getItem('tconnect_venue') || ''
    setVenueSlug(slug)

    if (slug) {
      fetch(`/api/venues/${slug}`)
        .then(r => r.json())
        .then(data => {
          if (data.success) setVenueName(data.venue?.name || '')
        })
        .catch(() => {})
    }

    // Must be logged in
    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      if (!user?.phone) router.replace('/login')
    } catch { router.replace('/login') }
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError('')

    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      const phone = user?.phone || ''
      const deviceMac = sessionStorage.getItem('tconnect_mac') || 'auto'

      const res = await fetch('/api/sessions/start-free', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          name: name.trim(),
          email: email.trim() || undefined,
          deviceMac,
          venueSlug,
          duration: 1800, // 30 minute free session
        }),
      })

      const data = await res.json()

      if (data.success) {
        // Update sessionStorage with saved name
        sessionStorage.setItem('tconnect_user', JSON.stringify({ ...user, name: name.trim() }))
        router.push(`/success?sessionId=${data.session.id}&duration=1800&amount=0&isFree=true`)
      } else {
        setError(data.error || 'Failed to start session')
      }
    } catch {
      setError('Connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col bg-midnight-900 relative"
      style={{
        backgroundImage: 'url(/packages-bg.webp)',
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed',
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
      </header>

      <main className="relative z-10 flex-1 px-6 pt-8 pb-12 md:px-10 flex flex-col">
        <div className="max-w-sm mx-auto w-full flex-1 flex flex-col justify-center">
          <div className="mb-8 text-center animate-fade-up animate-fade-up-2">
            <h1
              className="text-3xl font-bold text-white uppercase tracking-wide"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {venueName ? `Welcome to ${venueName}` : 'Almost There'}
            </h1>
            <span className="hero-rule mx-auto mt-3 mb-2" aria-hidden="true" />
            <p className="text-white/60 text-sm">
              Just a quick detail{venueName ? '' : 's'} and you&apos;ll be online.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="glass-card-dark p-6 shadow-2xl animate-fade-up animate-fade-up-3">
            <div className="mb-5">
              <label className="block text-sm font-medium text-white/60 mb-2 uppercase tracking-wider text-xs">
                Your name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Thabo Mokoena"
                className="w-full px-4 py-3.5 bg-white/10 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all placeholder:text-white/20 backdrop-blur-sm"
                autoFocus
                required
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-white/60 mb-2 uppercase tracking-wider text-xs">
                Email <span className="text-white/30">(optional)</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="thabo@example.com"
                className="w-full px-4 py-3.5 bg-white/10 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all placeholder:text-white/20 backdrop-blur-sm"
              />
            </div>

            {error && (
              <div className="mb-5 p-3 bg-red-500/20 border border-red-500/50 text-red-200 text-sm rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="w-full py-4 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 shadow-lg shadow-warm-amber/20 uppercase tracking-widest text-sm"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {loading ? 'Connecting...' : 'Connect Now — Free'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
