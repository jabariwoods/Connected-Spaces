'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function NewVenuePage() {
  const [form, setForm] = useState({
    name: '',
    location: '',
    routerIp: '',
    routerUsername: '',
    routerPassword: '',
    welcomeMessage: '',
    infoRequired: false,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      const res = await fetch('/api/admin/venues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          location: form.location,
          routerIp: form.routerIp,
          routerUsername: form.routerUsername,
          routerPassword: form.routerPassword,
          infoRequired: form.infoRequired,
        }),
      })

      const data = await res.json()

      if (data.success) {
        router.push('/admin/venues')
      } else {
        setError(data.error || 'Failed to create venue')
      }
    } catch {
      setError('Connection error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-alt">
      <header className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/admin/venues" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-700 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xs">TC</span>
            </div>
            <span className="font-semibold text-text-primary">New Venue</span>
          </Link>
          <Link href="/admin/venues" className="text-sm text-text-muted hover:text-text-primary">← Back</Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold text-text-primary mb-6">Onboard New Venue</h1>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-border p-6 shadow-sm space-y-5">
          {error && (
            <div className="p-3 bg-error-bg border border-error-border text-error text-sm rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Venue Name *</label>
            <input
              required
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. T Connect Office"
              className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Location *</label>
            <input
              required
              value={form.location}
              onChange={e => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Maseru, Lesotho"
              className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="border-t border-border pt-5">
            <h3 className="text-sm font-semibold text-text-primary mb-3">Router Configuration</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">Router IP / Hostname *</label>
                <input
                  required
                  value={form.routerIp}
                  onChange={e => setForm({ ...form, routerIp: e.target.value })}
                  placeholder="e.g. 192.168.88.1 or router.example.com"
                  className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">Username</label>
                  <input
                    value={form.routerUsername}
                    onChange={e => setForm({ ...form, routerUsername: e.target.value })}
                    placeholder="admin"
                    className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1.5">Password</label>
                  <input
                    type="password"
                    value={form.routerPassword}
                    onChange={e => setForm({ ...form, routerPassword: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1.5">Welcome Message</label>
            <textarea
              value={form.welcomeMessage}
              onChange={e => setForm({ ...form, welcomeMessage: e.target.value })}
              placeholder="Welcome to our venue! Get connected with T Connect WiFi."
              rows={2}
              className="w-full px-4 py-2.5 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <input
              type="checkbox"
              id="infoRequired"
              checked={form.infoRequired}
              onChange={e => setForm({ ...form, infoRequired: e.target.checked })}
              className="w-4 h-4 rounded border-border text-brand-600 focus:ring-brand-500"
            />
            <label htmlFor="infoRequired" className="text-sm text-text-secondary">
              Require name &amp; email before granting free access (free venue mode)
            </label>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 transition-colors disabled:opacity-50 text-sm"
            >
              {saving ? 'Onboarding...' : 'Onboard Venue'}
            </button>
            <Link
              href="/admin/venues"
              className="px-6 py-2.5 text-text-secondary font-medium rounded-lg border border-border hover:bg-surface-dark transition-colors text-sm"
            >
              Cancel
            </Link>
          </div>
        </form>
      </main>
    </div>
  )
}
