'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'

function PaymentContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const packageId = searchParams.get('packageId') || ''
  const price = searchParams.get('price') || '0'
  const pkgName = searchParams.get('name') || 'Package'
  const duration = searchParams.get('duration') || '3600'

  const handleMoPay = async () => {
    setLoading(true)
    setError('')

    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      const phone = user?.phone || 'unknown'

      // Create unique reference: CS_{packageId}_{phone}_{timestamp}
      const reference = `CS_${packageId}_${phone.replace(/[^a-zA-Z0-9]/g, '')}_${Date.now()}`

      // The redirect URL where MoPay will send the user back
      const baseUrl = window.location.origin
      const redirectUrl = `${baseUrl}/api/payments/mopay/callback`

      const res = await fetch('/api/payments/mopay/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: price,
          reference,
          redirectUrl,
          description: `T Connect WiFi — ${pkgName}`,
          customerName: user?.name || undefined,
        }),
      })

      const data = await res.json()

      if (data.success && data.paymentUrl) {
        // Redirect user to MoPay hosted checkout
        window.location.href = data.paymentUrl
      } else {
        setError(data.error || 'Failed to create payment session')
      }
    } catch {
      setError('Connection error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Check if there's a status/error in the URL (redirected back from MoPay)
  const returnStatus = searchParams.get('status')
  const returnError = searchParams.get('error')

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
      {/* Overlays for legibility */}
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
              Payment
            </h1>
            <span className="hero-rule mx-auto mt-3 mb-2" aria-hidden="true" />
            <p className="text-white/60 text-sm">Complete your purchase</p>
          </div>

          <div className="glass-card-dark p-6 shadow-2xl animate-fade-up animate-fade-up-3 mb-6">
            <h2 className="text-xs font-semibold text-white/50 mb-3 uppercase tracking-widest border-b border-white/10 pb-3">
              Order Summary
            </h2>
            <div className="flex items-center justify-between mb-2 mt-4">
              <span className="text-white font-medium">{pkgName}</span>
              <span className="text-xl font-bold text-warm-amber" style={{ fontFamily: 'var(--font-display)' }}>
                R{price}
              </span>
            </div>
            <p className="text-xs text-white/50">
              {parseInt(duration) >= 86400
                ? `${Math.floor(parseInt(duration) / 86400)} day${parseInt(duration) >= 172800 ? 's' : ''} access`
                : `${Math.floor(parseInt(duration) / 3600)} hour${parseInt(duration) >= 7200 ? 's' : ''} access`}
            </p>
          </div>

          {/* Error or return status messages */}
          {(error || returnError) && (
            <div className="mb-5 p-3 bg-red-500/20 border border-red-500/50 text-red-200 text-sm rounded-xl">
              {error || (returnStatus === 'failed' ? 'Payment failed. Please try again.' : returnError)}
            </div>
          )}

          {returnStatus === 'cancelled' && (
            <div className="mb-5 p-3 bg-amber-500/20 border border-amber-500/50 text-amber-200 text-sm rounded-xl">
              Payment was cancelled. Select a payment method to try again.
            </div>
          )}

          {/* MoPay payment button */}
          <div className="space-y-4 mb-8 animate-fade-up animate-fade-up-4">
            <button
              onClick={handleMoPay}
              disabled={loading}
              className="w-full p-4 bg-white/10 backdrop-blur-md rounded-xl border border-warm-amber/40 hover:border-warm-amber hover:bg-white/15 transition-all disabled:opacity-50 text-left shadow-lg group"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-[#16a34a]/20 rounded-xl flex items-center justify-center border border-[#16a34a]/50 shadow-[0_0_10px_rgba(22,163,74,0.2)]">
                    <span className="text-[#16a34a] font-bold text-sm" style={{ fontFamily: 'var(--font-display)' }}>
                      MP
                    </span>
                  </div>
                  <div>
                    <p className="font-bold text-white group-hover:text-warm-amber transition-colors">MoPay</p>
                    <p className="text-xs text-white/60">M-Pesa · EcoCash · Card</p>
                  </div>
                </div>
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-warm-amber border-t-transparent" />
                ) : (
                  <svg className="w-5 h-5 text-white/40 group-hover:text-warm-amber transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                )}
              </div>
            </button>

            <div className="flex items-center justify-center gap-3 text-xs text-white/40">
              <div className="flex items-center justify-center h-5">
                <img src="/mpesa.svg" alt="M-Pesa" className="h-full w-auto object-contain" />
              </div>
              <span>·</span>
              <div className="flex items-center justify-center h-5">
                <img src="/ecocash.svg" alt="EcoCash" className="h-full w-auto object-contain" />
              </div>
              <span>·</span>
              <div className="flex items-center justify-center h-4">
                <img src="/visa.svg" alt="Visa" className="h-full w-auto object-contain" />
              </div>
              <span>·</span>
              <div className="flex items-center justify-center h-5">
                <img src="/mastercard.svg" alt="Mastercard" className="h-full w-auto object-contain" />
              </div>
            </div>
          </div>

          <button
            onClick={() => router.back()}
            className="w-full mt-2 py-2 text-xs text-white/40 hover:text-white transition-colors uppercase tracking-widest animate-fade-up animate-fade-up-5"
            style={{ fontFamily: 'var(--font-display)' }}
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
      <div className="min-h-screen flex items-center justify-center bg-midnight-900">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-warm-amber border-t-transparent" />
      </div>
    }>
      <PaymentContent />
    </Suspense>
  )
}
