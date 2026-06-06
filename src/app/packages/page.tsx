'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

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
  const router = useRouter()

  useEffect(() => {
    fetch('/api/packages')
      .then(r => r.json())
      .then(data => {
        if (data.success) setPackages(data.packages)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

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
      <div className="min-h-screen flex items-center justify-center bg-warm-50">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-warm-amber border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-warm-50 relative overflow-hidden">
      <div className="ambient-glow w-[500px] h-[500px] bg-warm-amber -top-32 -right-24" />
      <div className="ambient-glow w-[300px] h-[300px] bg-brand-blue bottom-0 left-0" />

      <header className="relative z-10 px-6 pt-16 pb-24">
        <div className="max-w-md mx-auto text-center">
          <div className="w-12 h-12 bg-warm-amber-light rounded-xl flex items-center justify-center mx-auto mb-4 border border-warm-amber-border">
            <svg className="w-6 h-6 text-warm-amber" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-navy-900" style={{ fontFamily: 'var(--font-display)' }}>
            Choose a Package
          </h1>
          <p className="text-text-muted text-sm mt-1">Select internet access for your session</p>
        </div>
      </header>

      <main className="relative z-10 flex-1 px-6 -mt-16">
        <div className="max-w-sm mx-auto">
          {error && (
            <div className="mb-4 p-3 bg-error-bg border border-error-border text-error text-sm rounded-xl">
              {error}
            </div>
          )}

          <div className="space-y-3 mb-4">
            {packages.map((pkg) => (
              <button
                key={pkg.id}
                onClick={() => setSelected(pkg.id)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                  selected === pkg.id
                    ? 'bg-warm-amber-light border-warm-amber shadow-md shadow-warm-amber/10'
                    : 'bg-white border-warm-200 hover:border-warm-300 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {selected === pkg.id && (
                      <div className="w-5 h-5 bg-warm-amber rounded-full flex items-center justify-center shadow-sm shadow-warm-amber/30">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                    <div className={selected !== pkg.id ? 'pl-8' : ''}>
                      <span className="font-semibold text-text-primary">{pkg.name}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-text-muted">{pkg.speed}</span>
                        <span className="text-xs text-text-muted">·</span>
                        <span className="text-xs text-text-muted">
                          {pkg.duration >= 86400
                            ? `${Math.floor(pkg.duration / 86400)} day${pkg.duration >= 172800 ? 's' : ''}`
                            : `${Math.floor(pkg.duration / 3600)} hour${pkg.duration >= 7200 ? 's' : ''}`}
                        </span>
                        {pkg.isFree && (
                          <>
                            <span className="text-xs text-text-muted">·</span>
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
                  <div className="mt-2">
                    <span className="inline-block text-[10px] font-semibold text-warm-amber bg-warm-amber-light px-2 py-0.5 rounded-full border border-warm-amber-border">
                      Best Value
                    </span>
                  </div>
                )}
              </button>
            ))}
          </div>

          <button
            onClick={activating ? undefined : handleContinue}
            disabled={!selected || activating}
            className="w-full py-3.5 bg-warm-amber text-white font-bold rounded-xl hover:bg-amber-600 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 shadow-lg shadow-warm-amber/20 mb-8"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {activating
              ? 'Activating...'
              : packages.find(p => p.id === selected)?.isFree
                ? 'Connect Now — Free'
                : 'Continue to Payment'}
          </button>
        </div>
      </main>
    </div>
  )
}
