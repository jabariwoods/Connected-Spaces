'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (data.success) {
        localStorage.setItem('adminAuth', JSON.stringify({
          token: data.token,
          email,
          loggedInAt: new Date().toISOString(),
        }))
        router.push('/admin/dashboard')
      } else {
        setError(data.error || 'Invalid credentials')
      }
    } catch {
      setError('Connection error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-midnight-900 flex flex-col items-center justify-center px-4 relative">
      
      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <header className="absolute top-0 left-0 right-0 p-6 md:p-10 flex justify-center">
        <Image
          src="/Tconnect_white.avif"
          alt="T-Connect logo"
          width={140}
          height={44}
          priority
          className="object-contain opacity-90"
          style={{ height: 'auto' }}
        />
      </header>

      <div className="w-full max-w-md bg-midnight-800 border border-white/10 rounded-2xl shadow-2xl p-8 relative z-10 mt-16">
        <div className="text-center mb-8 pb-6 border-b border-white/5">
          <h1 
            className="text-xl font-bold text-white uppercase tracking-widest" 
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Admin Portal
          </h1>
          <p className="text-sm text-white/40 mt-2 uppercase tracking-wider text-[10px]">
            Restricted Access
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl text-center">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-white/60 mb-2 uppercase tracking-wider">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@tconnect.co.ls"
              className="w-full px-4 py-3 bg-midnight-900 border border-white/10 rounded-xl text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all font-mono"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-white/60 mb-2 uppercase tracking-wider">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-midnight-900 border border-white/10 rounded-xl text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-warm-amber focus:ring-1 focus:ring-warm-amber/50 transition-all font-mono"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3.5 bg-warm-amber text-midnight-900 font-bold rounded-xl hover:bg-warm-amber-glow transition-all disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest text-sm"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
      
      <p className="text-white/20 text-[10px] uppercase tracking-widest mt-8 font-mono">
        © {new Date().getFullYear()} T-Connect
      </p>
    </div>
  )
}
