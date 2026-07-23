'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

const formatPhoneDisplay = (digits: string) => {
  if (digits.length <= 2) return digits
  if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`
}

export default function LoginPage() {
  const [step, setStep] = useState<'phone' | 'otp' | 'free'>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [devOtp, setDevOtp] = useState('')
  const [error, setError] = useState('')
  const [venueFree, setVenueFree] = useState(false)
  const [venueName, setVenueName] = useState('')
  const [freeName, setFreeName] = useState('')
  const [freeSurname, setFreeSurname] = useState('')
  const [freePhone, setFreePhone] = useState('')
  const [freeEmail, setFreeEmail] = useState('')
  const [freeTermsAccepted, setFreeTermsAccepted] = useState(false)
  const router = useRouter()
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  // Capture venue + MAC address from hotspot redirect URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const mac = params.get('mac')
    if (mac) {
      sessionStorage.setItem('tconnect_mac', mac)
    }
    const ip = params.get('ip')
    if (ip) {
      sessionStorage.setItem('tconnect_ip', ip)
    }
    const venue = params.get('venue')
    if (venue) {
      sessionStorage.setItem('tconnect_venue', venue)
      // ponytail: check if this venue is in free event mode — skip login if so
      fetch(`/api/venues/${venue}`)
        .then(r => r.json())
        .then(data => {
          if (data.success && data.venue?.freeEventMode) {
            setVenueFree(true)
            setVenueName(data.venue.name)
            setStep('free')
          }
        })
        .catch(() => {})
    }
  }, [])

  useEffect(() => {
    if (step === 'otp') {
      inputRefs.current[0]?.focus()
    }
  }, [step])

  const handlePhoneChange = (value: string) => {
    const digits = value.replace(/[^0-9]/g, '')
    if (digits.length > 8) return
    setPhone(digits)
  }

  const handleSendOtp = async () => {
    if (phone.length < 8) return
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: `+266${phone}` }),
      })
      const data = await res.json()

      if (data.success) {
        setDevOtp(data.otp)
        sessionStorage.setItem('tconnect_user', JSON.stringify({ phone: `+266${phone}` }))
        setStep('otp')
      } else {
        setError(data.error || 'Failed to send OTP')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleOtpChange = (index: number, value: string) => {
    const digit = value.replace(/[^0-9]/g, '').slice(-1)
    const newOtp = [...otp]
    newOtp[index] = digit
    setOtp(newOtp)

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handleVerifyOtp = async () => {
    const otpString = otp.join('')
    if (otpString.length !== 6) return
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: `+266${phone}`, otp: otpString }),
      })
      const data = await res.json()

      if (data.success) {
        sessionStorage.setItem('tconnect_user', JSON.stringify(data.user))
        
        // ponytail: if venue requires info and user has no name, collect info first
        const venueSlug = sessionStorage.getItem('tconnect_venue')
        const userName = data.user?.name
        
        if (venueSlug && !userName) {
          try {
            const vRes = await fetch(`/api/venues/${venueSlug}`)
            const vData = await vRes.json()
            if (vData.success && vData.venue?.infoRequired) {
              router.push(`/register?venue=${venueSlug}`)
              return
            }
          } catch { /* fall through to /account */ }
        }
        
        router.push('/account')
      } else {
        setError(data.error || 'Invalid OTP')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleConnectFree = async () => {
    if (!freeName.trim() || !freeSurname.trim() || !freePhone.trim()) {
      setError('Name, surname, and phone are required')
      return
    }
    if (!freeTermsAccepted) {
      setError('Please accept the terms and conditions')
      return
    }
    setLoading(true)
    setError('')
    try {
      const fullPhone = `+266${freePhone.replace(/[^0-9]/g, '')}`
      const res = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: fullPhone, sms: false }),
      })
      const data = await res.json()
      if (!data.success) { setError('Connection failed'); return }

      const verifyRes = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: fullPhone, otp: data.otp }),
      })
      const verifyData = await verifyRes.json()
      if (!verifyData.success) { setError('Connection failed'); return }

      sessionStorage.setItem('tconnect_user', JSON.stringify(verifyData.user))

      const venueSlug = sessionStorage.getItem('tconnect_venue')
      const pkgRes = await fetch(`/api/packages?venue=${venueSlug}`)
      const pkgData = await pkgRes.json()
      const freePkg = pkgData.packages?.find((p: any) => p.isFree)
      if (!freePkg) { setError('Free package not found'); return }

      const sessionRes = await fetch('/api/sessions/start-free', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: fullPhone,
          packageId: freePkg.id,
          duration: freePkg.duration,
          name: `${freeName.trim()} ${freeSurname.trim()}`,
          email: freeEmail.trim() || undefined,
          venueSlug,
          deviceMac: sessionStorage.getItem('tconnect_mac') || 'auto',
        }),
      })
      const sessionData = await sessionRes.json()
      if (sessionData.success) {
        router.push(`/success?sessionId=${sessionData.session.id}&duration=${freePkg.duration}&amount=0&isFree=true`)
      } else {
        setError(sessionData.error || 'Failed to start session')
      }
    } catch {
      setError('Network error. Please try again.')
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
              Get Connected
            </h1>
            <span className="hero-rule mx-auto mt-3 mb-2" aria-hidden="true" />
            <p className="text-white/60 text-sm">
              {step === 'phone' ? 'Verify your number to start' : step === 'otp' ? 'Enter the code sent to your phone' : 'Free WiFi — no login needed'}
            </p>
          </div>

          <div className="glass-card-dark p-6 shadow-2xl animate-fade-up animate-fade-up-3">
            {step === 'phone' ? (
              <>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-white/60 mb-2 uppercase tracking-wider text-xs">
                    Your phone number
                  </label>
                  <div className="flex items-center gap-0">
                    <div className="bg-white/5 border border-white/10 rounded-l-xl px-4 py-3.5 text-sm text-white/50 font-mono border-r-0 shrink-0">
                      +266
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={formatPhoneDisplay(phone)}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder="50 123 456"
                      className="w-full px-4 py-3.5 bg-white/10 border border-white/10 rounded-r-xl text-white text-sm outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all placeholder:text-white/20 font-mono tracking-wider backdrop-blur-sm"
                      autoFocus
                    />
                  </div>
                  <p className="text-xs text-white/30 mt-2">Enter your 8-digit Lesotho mobile number</p>
                </div>

                {error && (
                  <div className="mb-5 p-3 bg-red-500/20 border border-red-500/50 text-red-200 text-sm rounded-xl">
                    {error}
                  </div>
                )}

                <button
                  onClick={handleSendOtp}
                  disabled={loading || phone.length < 8}
                  className="w-full py-4 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 shadow-lg shadow-warm-amber/20 uppercase tracking-widest text-sm"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {loading ? 'Sending...' : 'Send OTP'}
                </button>
              </>
            ) : step === 'otp' ? (
              <>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-white/60 mb-3 uppercase tracking-wider text-xs text-center">
                    Verification Code
                  </label>
                  <div className="flex gap-2 justify-center">
                    {otp.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => { inputRefs.current[index] = el }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        className="w-11 h-12 md:w-12 md:h-14 text-center bg-white/10 border border-white/10 rounded-xl text-white text-lg font-bold outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all font-mono backdrop-blur-sm"
                      />
                    ))}
                  </div>

                  {devOtp && (
                    <p className="text-center text-xs text-warm-amber/90 bg-warm-amber/10 py-2 rounded-lg mt-4 font-mono border border-warm-amber/20">
                      DEV: Your OTP is <span className="font-bold text-warm-amber">{devOtp}</span>
                    </p>
                  )}
                </div>

                {error && (
                  <div className="mb-5 p-3 bg-red-500/20 border border-red-500/50 text-red-200 text-sm rounded-xl">
                    {error}
                  </div>
                )}

                <button
                  onClick={handleVerifyOtp}
                  disabled={loading || otp.join('').length !== 6}
                  className="w-full py-4 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 shadow-lg shadow-warm-amber/20 uppercase tracking-widest text-sm"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {loading ? 'Verifying...' : 'Verify'}
                </button>

                <button
                  onClick={() => setStep('phone')}
                  className="w-full mt-4 py-2 text-xs text-white/40 hover:text-white transition-colors uppercase tracking-widest"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  ← Change phone number
                </button>
              </>
            ) : (
              <>
                <div className="text-center mb-5">
                  <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="text-white/60 text-xs">{venueName || 'This venue'} — Free WiFi</p>
                </div>

                <div className="space-y-3 mb-4">
                  <div className="flex gap-2">
                    <input
                      value={freeName}
                      onChange={e => setFreeName(e.target.value)}
                      placeholder="Name"
                      className="w-1/2 px-3 py-2.5 bg-white/10 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all placeholder:text-white/30 backdrop-blur-sm"
                    />
                    <input
                      value={freeSurname}
                      onChange={e => setFreeSurname(e.target.value)}
                      placeholder="Surname"
                      className="w-1/2 px-3 py-2.5 bg-white/10 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all placeholder:text-white/30 backdrop-blur-sm"
                    />
                  </div>
                  <div className="flex items-center gap-0">
                    <div className="bg-white/5 border border-white/10 rounded-l-xl px-3 py-2.5 text-sm text-white/50 font-mono border-r-0 shrink-0">+266</div>
                    <input
                      value={freePhone}
                      onChange={e => setFreePhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))}
                      placeholder="50 123 456"
                      className="flex-1 px-3 py-2.5 bg-white/10 border border-white/10 rounded-r-xl text-white text-sm outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all placeholder:text-white/30 backdrop-blur-sm"
                    />
                  </div>
                  <input
                    value={freeEmail}
                    onChange={e => setFreeEmail(e.target.value)}
                    placeholder="Email (optional)"
                    type="email"
                    className="w-full px-3 py-2.5 bg-white/10 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all placeholder:text-white/30 backdrop-blur-sm"
                  />
                </div>

                <div className="flex items-center gap-2 mb-4">
                  <input
                    type="checkbox"
                    id="accept-terms"
                    checked={freeTermsAccepted}
                    onChange={e => setFreeTermsAccepted(e.target.checked)}
                    className="w-4 h-4 rounded border-white/30 text-warm-amber focus:ring-warm-amber/50 bg-white/10"
                  />
                  <label htmlFor="accept-terms" className="text-xs text-white/60">
                    I accept the{' '}
                    <a href="/terms" target="_blank" className="text-warm-amber underline hover:text-warm-amber-glow transition-colors">
                      Terms and Conditions
                    </a>
                  </label>
                </div>

                {error && (
                  <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 text-red-200 text-sm rounded-xl">{error}</div>
                )}

                <button
                  onClick={handleConnectFree}
                  disabled={loading}
                  className="w-full py-3.5 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg shadow-warm-amber/20 uppercase tracking-widest text-sm"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {loading ? 'Connecting...' : 'Connect — Free'}
                </button>
              </>
            )}
          </div>
          
        </div>
      </main>
    </div>
  )
}