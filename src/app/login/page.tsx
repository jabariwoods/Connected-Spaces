'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'

const formatPhoneDisplay = (digits: string) => {
  if (digits.length <= 2) return digits
  if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`
}

export default function LoginPage() {
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [devOtp, setDevOtp] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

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
        router.push('/packages')
      } else {
        setError(data.error || 'Invalid OTP')
      }
    } catch {
      setError('Network error. Please try again.')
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
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.858 15.355-5.858 21.213 0" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-navy-900" style={{ fontFamily: 'var(--font-display)' }}>
            Connect to WiFi
          </h1>
          <p className="text-text-muted text-sm mt-1">Verify your number to get started</p>
        </div>
      </header>

      {/* Card */}
      <main className="relative z-10 flex-1 px-6 -mt-16">
        <div className="max-w-sm mx-auto">
          <div className="bg-white/80 backdrop-blur-xl border border-warm-200 rounded-2xl p-6 shadow-sm shadow-warm-amber/5">
            {step === 'phone' ? (
              <>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-text-secondary mb-2">
                    Your phone number
                  </label>
                  <div className="flex items-center gap-0">
                    <div className="bg-warm-100 border border-warm-200 rounded-l-xl px-3 py-3 text-sm text-text-muted font-mono border-r-0 shrink-0">
                      +266
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={formatPhoneDisplay(phone)}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder="50 123 456"
                      className="w-full px-4 py-3 bg-white border border-warm-200 rounded-r-xl text-text-primary text-sm outline-none focus:border-warm-amber focus:ring-2 focus:ring-warm-amber/20 transition-all placeholder:text-text-muted/50 font-mono tracking-wider"
                      autoFocus
                    />
                  </div>
                  <p className="text-xs text-text-muted mt-2">Enter your 8-digit Lesotho mobile number</p>
                </div>

                {error && (
                  <div className="mb-4 p-3 bg-error-bg border border-error-border text-error text-sm rounded-lg">
                    {error}
                  </div>
                )}

                <button
                  onClick={handleSendOtp}
                  disabled={loading || phone.length < 8}
                  className="w-full py-3.5 bg-warm-amber text-white font-bold rounded-xl hover:bg-amber-600 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 shadow-lg shadow-warm-amber/20"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {loading ? 'Sending...' : 'Send OTP'}
                </button>
              </>
            ) : (
              <>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-text-secondary mb-3">
                    Enter verification code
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
                        className="w-11 h-12 text-center bg-white border border-warm-200 rounded-xl text-text-primary text-lg font-bold outline-none focus:border-warm-amber focus:ring-2 focus:ring-warm-amber/20 transition-all font-mono"
                      />
                    ))}
                  </div>

                  {devOtp && (
                    <p className="text-center text-xs text-warm-amber/70 bg-warm-amber-light py-2 rounded-lg mt-3 font-mono border border-warm-amber-border">
                      DEV: Your OTP is <span className="font-bold text-warm-amber">{devOtp}</span>
                    </p>
                  )}
                </div>

                {error && (
                  <div className="mb-4 p-3 bg-error-bg border border-error-border text-error text-sm rounded-lg">
                    {error}
                  </div>
                )}

                <button
                  onClick={handleVerifyOtp}
                  disabled={loading || otp.join('').length !== 6}
                  className="w-full py-3.5 bg-warm-amber text-white font-bold rounded-xl hover:bg-amber-600 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 shadow-lg shadow-warm-amber/20"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {loading ? 'Verifying...' : 'Verify'}
                </button>

                <button
                  onClick={() => setStep('phone')}
                  className="w-full mt-3 py-2 text-sm text-text-muted hover:text-text-secondary transition-colors"
                >
                  ← Change phone number
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}