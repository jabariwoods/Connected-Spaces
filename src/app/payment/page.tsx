'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

function PaymentContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const packageId = searchParams.get('packageId') || ''
  const price = searchParams.get('price') || '0'
  const pkgName = searchParams.get('name') || 'Package'
  const duration = searchParams.get('duration') || '3600'

  const handleMpesa = async () => {
    setLoading(true)
    setError('')

    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      const phone = user?.phone || ''

      const res = await fetch('/api/payments/stk-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          packageId,
          amount: parseFloat(price),
        }),
      })
      const data = await res.json()

      if (data.success) {
        router.push(`/success?sessionId=mock-${Date.now()}&duration=${duration}&amount=${price}`)
      } else {
        setError(data.error || 'Payment failed. Please try again.')
      }
    } catch {
      setError('Connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-warm-50 relative overflow-hidden">
      {/* Ambient glow */}
      <div className="ambient-glow w-[500px] h-[500px] bg-warm-amber -top-32 -right-24" />
      <div className="ambient-glow w-[300px] h-[300px] bg-brand-blue bottom-0 left-0" />

      {/* Header */}
      <header className="relative z-10 px-6 pt-16 pb-24">
        <div className="max-w-md mx-auto text-center">
          <div className="w-12 h-12 bg-warm-amber-light rounded-xl flex items-center justify-center mx-auto mb-4 border border-warm-amber-border">
            <svg className="w-6 h-6 text-warm-amber" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-navy-900" style={{ fontFamily: 'var(--font-display)' }}>
            Payment
          </h1>
          <p className="text-text-muted text-sm mt-1">Choose how to pay</p>
        </div>
      </header>

      {/* Payment card */}
      <main className="relative z-10 flex-1 px-6 -mt-16">
        <div className="max-w-sm mx-auto">
          {/* Order summary */}
          <div className="bg-white/80 backdrop-blur-xl border border-warm-200 rounded-2xl p-6 shadow-sm mb-4">
            <h2 className="text-xs font-semibold text-text-muted mb-3 uppercase tracking-widest">
              Order Summary
            </h2>
            <div className="flex items-center justify-between mb-2">
              <span className="text-text-primary font-medium">{pkgName}</span>
              <span className="text-lg font-bold text-warm-amber" style={{ fontFamily: 'var(--font-display)' }}>
                R{price}
              </span>
            </div>
            <p className="text-xs text-text-muted">
              {parseInt(duration) >= 86400
                ? `${Math.floor(parseInt(duration) / 86400)} day${parseInt(duration) >= 172800 ? 's' : ''} access`
                : `${Math.floor(parseInt(duration) / 3600)} hour${parseInt(duration) >= 7200 ? 's' : ''} access`}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-error-bg border border-error-border text-error text-sm rounded-xl">
              {error}
            </div>
          )}

          {/* Payment methods */}
          <div className="space-y-3 mb-8">
            <button
              onClick={handleMpesa}
              disabled={loading}
              className="w-full p-4 bg-white/80 backdrop-blur-xl rounded-xl border border-warm-200 hover:border-warm-300 transition-all disabled:opacity-50 text-left shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-success-bg rounded-xl flex items-center justify-center border border-success-border">
                    <span className="text-success font-bold text-sm" style={{ fontFamily: 'var(--font-display)' }}>
                      MP
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-text-primary">M-Pesa</p>
                    <p className="text-xs text-text-muted">Pay with mobile money</p>
                  </div>
                </div>
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-warm-amber border-t-transparent" />
                ) : (
                  <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                )}
              </div>
            </button>

            <div className="bg-white/50 rounded-xl border border-warm-200 opacity-50 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-warm-100 rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-text-muted">Card Payment</p>
                    <p className="text-xs text-text-muted/50">Visa / Mastercard</p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-warning bg-warning-bg px-2 py-0.5 rounded-full border border-warm-amber-border">
                  Coming Soon
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => router.back()}
            className="w-full py-2.5 text-sm text-text-muted hover:text-text-secondary text-center transition-colors"
          >
            ← Back to packages
          </button>
        </div>
      </main>
    </div>
  )
}

export default function PaymentPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-warm-50">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-warm-amber border-t-transparent" />
      </div>
    }>
      <PaymentContent />
    </Suspense>
  )
}