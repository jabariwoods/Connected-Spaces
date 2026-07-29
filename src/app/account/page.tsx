'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

interface Session {
  id: string
  phone: string
  packageName: string
  venueName: string
  startedAt: string
  expiresAt: string
  status: string
  amount: number
  isFree: boolean
}

export default function AccountPage() {
  const router = useRouter()
  const [balance, setBalance] = useState<number | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [voucherCode, setVoucherCode] = useState('')
  const [redeeming, setRedeeming] = useState(false)
  const [message, setMessage] = useState('')
  const [phone, setPhone] = useState('')

  const getPhone = useCallback(() => {
    try {
      const user = JSON.parse(sessionStorage.getItem('tconnect_user') || '{}')
      return user?.phone || ''
    } catch {
      return ''
    }
  }, [])

  useEffect(() => {
    const p = getPhone()
    setPhone(p)
    if (!p) {
      setLoading(false)
      return
    }

    // Fetch balance
    fetch(`/api/users/balance?phone=${encodeURIComponent(p)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setBalance(data.balance)
      })
      .catch(() => {})

    // Fetch sessions (filtered client-side — ponytail: add server-side filter if > 100 sessions)
    fetch('/api/sessions')
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setSessions(
            data.sessions
              .filter((s: Session) => s.phone === p)
              .slice(0, 10),
          )
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [getPhone])

  const handleRedeem = async () => {
    if (!voucherCode.trim()) return
    setRedeeming(true)
    setMessage('')
    try {
      const res = await fetch('/api/vouchers/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: voucherCode.trim(), phone }),
      })
      const data = await res.json()
      if (data.success) {
        setMessage(`Voucher redeemed! R${data.amount} added.`)
        setVoucherCode('')
        setBalance((b) => (b ?? 0) + data.amount)
      } else {
        setMessage(data.error || 'Failed to redeem')
      }
    } catch {
      setMessage('Connection error')
    } finally {
      setRedeeming(false)
    }
  }

  if (!phone) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-midnight-900">
        <div className="glass-card-dark p-8 text-center max-w-sm">
          <p className="text-white/70 mb-4">Not signed in.</p>
          <button
            onClick={() => router.push('/login')}
            className="py-2 px-6 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow transition-all uppercase tracking-widest text-sm"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Sign In
          </button>
        </div>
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
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="absolute inset-0 bg-midnight-900/60 pointer-events-none" aria-hidden="true" />
      <div className="hero-overlay fixed inset-0 z-0" aria-hidden="true" />

      <header className="relative z-10 flex items-start justify-between px-6 pt-6 md:px-10 md:pt-8">
        <div className="animate-fade-up animate-fade-up-1">
          <Image src="/Tconnect_white.avif" alt="T-Connect logo" width={120} height={38} priority className="object-contain" style={{ height: 'auto' }} />
        </div>
        <div className="animate-fade-up animate-fade-up-1 flex items-start gap-4">
          <button
            onClick={() => router.push('/active')}
            className="text-white/50 hover:text-warm-amber text-xs uppercase tracking-widest transition-colors mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Active
          </button>
          <button
            onClick={() => router.push('/packages')}
            className="text-white/50 hover:text-warm-amber text-xs uppercase tracking-widest transition-colors mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Packages
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 px-6 pt-8 pb-12 md:px-10 flex flex-col">
        <div className="max-w-md mx-auto w-full flex-1 flex flex-col">
          <div className="mb-6 animate-fade-up animate-fade-up-2">
            <h1 className="text-3xl md:text-4xl font-bold text-white uppercase leading-[1.05]" style={{ fontFamily: 'var(--font-display)' }}>
              My<span className="text-warm-amber"> Account</span>
            </h1>
            <span className="hero-rule mt-3 mb-2" aria-hidden="true" />
            <p className="text-white/60 text-sm">{phone}</p>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-warm-amber border-t-transparent" />
            </div>
          ) : (
            <>
              {/* Balance card */}
              <div className="glass-card-dark p-6 mb-4 animate-fade-up animate-fade-up-3">
                <p className="text-xs text-white/50 uppercase tracking-widest mb-1">Available Credit</p>
                <p className="text-4xl font-bold text-warm-amber" style={{ fontFamily: 'var(--font-display)' }}>
                  R{balance !== null ? Number(balance).toFixed(2) : '0.00'}
                </p>
              </div>

              {/* Voucher redeem */}
              <div className="glass-card-dark p-6 mb-4 animate-fade-up animate-fade-up-4">
                <div className="flex items-center gap-2 mb-3">
                  <img src="/images/ottvoucher-logo.png" alt="OTT Voucher" className="h-5 w-auto object-contain" />
                  <span className="text-xs text-white/40 uppercase tracking-widest">Redeem</span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    placeholder="Enter voucher code"
                    className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white text-sm placeholder-white/30 focus:outline-none focus:border-warm-amber transition-colors"
                  />
                  <button
                    onClick={handleRedeem}
                    disabled={redeeming || !voucherCode.trim()}
                    className="px-5 py-3 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow transition-all disabled:opacity-50 uppercase tracking-widest text-sm whitespace-nowrap"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {redeeming ? '...' : 'Redeem'}
                  </button>
                </div>
                {message && (
                  <p className={`mt-2 text-sm ${message.includes('added') ? 'text-success' : 'text-red-400'}`}>
                    {message}
                  </p>
                )}
              </div>

              {/* Recent sessions */}
              <div className="glass-card-dark p-6 animate-fade-up animate-fade-up-5 flex-1">
                <h2 className="text-xs font-semibold text-white/50 mb-3 uppercase tracking-widest border-b border-white/10 pb-3">
                  Recent Sessions
                </h2>
                {sessions.length === 0 ? (
                  <p className="text-white/40 text-sm py-4 text-center">No sessions yet.</p>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((s) => (
                      <div key={s.id} className="flex items-center justify-between text-sm py-2 border-b border-white/5 last:border-0">
                        <div>
                          <p className="text-white font-medium">{s.packageName}</p>
                          <p className="text-xs text-white/40">
                            {new Date(s.startedAt).toLocaleDateString()} · {s.venueName}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`text-xs font-semibold uppercase ${s.status === 'active' ? 'text-success' : 'text-white/40'}`}>
                            {s.status}
                          </span>
                          <p className="text-xs text-white/40">
                            {s.isFree ? 'Free' : `M${s.amount}`}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom nav */}
              <div className="flex gap-3 mt-6 animate-fade-up animate-fade-up-6">
                <button
                  onClick={() => router.push('/packages')}
                  className="flex-1 py-3 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow transition-all uppercase tracking-widest text-sm"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Buy Access
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
