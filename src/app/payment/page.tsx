'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'

function PaymentContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [balance, setBalance] = useState<number | null>(null)
  const [creditLoading, setCreditLoading] = useState(false)
  const [voucherCode, setVoucherCode] = useState('')
  const [voucherMsg, setVoucherMsg] = useState('')
  const [voucherLoading, setVoucherLoading] = useState(false)

  const packageId = searchParams.get('packageId') || ''
  const price = parseFloat(searchParams.get('price') || '0')
  const priceStr = searchParams.get('price') || '0'
  const pkgName = searchParams.get('name') || 'Package'
  const duration = searchParams.get('duration') || '3600'

  // Fetch user balance on mount
  useEffect(() => {
    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      const phone = user?.phone || ''
      if (phone) {
        fetch(`/api/users/balance?phone=${encodeURIComponent(phone)}`)
          .then((r) => r.json())
          .then((data) => {
            if (data.success) setBalance(data.balance)
          })
          .catch(() => {})
      }
    } catch {
      // sessionStorage not available
    }
  }, [])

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
          amount: priceStr,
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

  const handleCreditPay = async () => {
    setCreditLoading(true)
    setError('')

    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      const phone = user?.phone || ''
      const mac = sessionStorage.getItem('tconnect_mac') || 'auto'

      const res = await fetch('/api/payments/credit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          packageId,
          duration: parseInt(duration),
          deviceMac: mac,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setBalance(data.newBalance)
        router.push(
          `/success?sessionId=${data.session.id}&duration=${duration}&amount=${priceStr}&paymentMethod=credit&isFree=false`,
        )
      } else {
        setError(data.error || 'Payment failed')
      }
    } catch {
      setError('Connection error. Please try again.')
    } finally {
      setCreditLoading(false)
    }
  }

  const handleRedeemVoucher = async () => {
    if (!voucherCode.trim()) return
    setVoucherLoading(true)
    setVoucherMsg('')
    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      const phone = user?.phone || ''
      const res = await fetch('/api/vouchers/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: voucherCode.trim(), phone }),
      })
      const data = await res.json()
      if (data.success) {
        setVoucherMsg(`R${data.amount} added!`)
        setVoucherCode('')
        setBalance((b) => (b ?? 0) + data.amount)
      } else {
        setVoucherMsg(data.error || 'Invalid code')
      }
    } catch {
      setVoucherMsg('Connection error')
    } finally {
      setVoucherLoading(false)
    }
  }

  // Check if there's a status/error in the URL (redirected back from MoPay)
  const returnStatus = searchParams.get('status')
  const returnError = searchParams.get('error')

  const canUseCredit = balance !== null && balance >= price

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
                R{priceStr}
              </span>
            </div>
            <p className="text-xs text-white/50">
              {parseInt(duration) >= 86400
                ? `${Math.floor(parseInt(duration) / 86400)} day${parseInt(duration) >= 172800 ? 's' : ''} access`
                : `${Math.floor(parseInt(duration) / 3600)} hour${parseInt(duration) >= 7200 ? 's' : ''} access`}
            </p>
            {balance !== null && (
              <p className="text-xs text-white/40 mt-3 pt-3 border-t border-white/10">
                Balance: <span className="text-warm-amber font-semibold">R{balance.toFixed(2)}</span>
              </p>
            )}
          </div>

          {/* Voucher redeem — ponytail: redeem right at checkout */}
          <div className="glass-card-dark p-4 mb-4 animate-fade-up animate-fade-up-4">
            <div className="flex items-center gap-2 mb-3">
              <img src="/images/ottvoucher-logo.png" alt="OTT Voucher" className="h-5 w-auto object-contain" />
              <span className="text-xs text-white/40 uppercase tracking-widest">Redeem</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                placeholder="Enter code"
                className="flex-1 bg-white/10 border border-white/20 rounded-xl px-3 py-2.5 text-white text-sm placeholder-white/30 focus:outline-none focus:border-warm-amber transition-colors"
              />
              <button
                onClick={handleRedeemVoucher}
                disabled={voucherLoading || !voucherCode.trim()}
                className="px-4 py-2.5 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow transition-all disabled:opacity-50 uppercase tracking-widest text-xs whitespace-nowrap"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {voucherLoading ? '...' : 'Redeem'}
              </button>
            </div>
            {voucherMsg && (
              <p className={`mt-2 text-xs ${voucherMsg.includes('added') ? 'text-success' : 'text-red-400'}`}>
                {voucherMsg}
              </p>
            )}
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

          {/* Payment method buttons */}
          <div className="space-y-4 mb-8 animate-fade-up animate-fade-up-4">

            {/* Pay with Credit — shown only if balance >= price */}
            {canUseCredit && (
              <button
                onClick={handleCreditPay}
                disabled={creditLoading}
                className="w-full p-4 bg-white/10 backdrop-blur-md rounded-xl border border-success/40 hover:border-success hover:bg-white/15 transition-all disabled:opacity-50 text-left shadow-lg group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-success/20 rounded-xl flex items-center justify-center border border-success/50 shadow-[0_0_10px_rgba(22,163,74,0.2)]">
                      <svg className="w-6 h-6 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-bold text-white group-hover:text-success transition-colors">Pay with Credit</p>
                      <p className="text-xs text-white/60">Balance: R{balance.toFixed(2)}</p>
                    </div>
                  </div>
                  {creditLoading ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-success border-t-transparent" />
                  ) : (
                    <svg className="w-5 h-5 text-white/40 group-hover:text-success transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                    </svg>
                  )}
                </div>
              </button>
            )}

            {/* MoPay payment button */}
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
