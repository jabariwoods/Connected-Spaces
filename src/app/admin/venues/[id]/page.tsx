'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

interface ActiveUser {
  sessionId: string
  phone: string
  packageName: string
  startedAt: string
  expiresAt: string
  deviceMac: string
}

interface VenuePackage {
  id: string
  name: string
  price: number
  durationHours: number
  speedLimit: string
  isActive: boolean
}

interface VenueStats {
  totalSessions: number
  activeSessions: number
  revenueToday: number
  revenueWeek: number
  revenueMonth: number
}

export default function VenueDetailPage() {
  const params = useParams()
  const router = useRouter()
  const venueId = params.id as string

  const [venue, setVenue] = useState<{
    id: string
    name: string
    location: string
    routerIp: string
    status: string
    freeEventMode: boolean
    freeEventHours: number
    createdAt: string
  } | null>(null)

  const [packages, setPackages] = useState<VenuePackage[]>([])
  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([])
  const [stats, setStats] = useState<VenueStats>({
    totalSessions: 0,
    activeSessions: 0,
    revenueToday: 0,
    revenueWeek: 0,
    revenueMonth: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('adminAuth')
    if (!saved) {
      router.push('/admin/login')
      return
    }

    fetch(`/api/admin/venues/${venueId}`)
      .then(r => r.json())
      .then(data => {
        if (!data.success) {
          setError(data.error || 'Failed to load venue')
          return
        }
        setVenue(data.venue)
        setPackages(data.packages || [])
        setActiveUsers(data.activeUsers || [])
        setStats(data.stats)
      })
      .catch(() => setError('Connection error'))
      .finally(() => setLoading(false))
  }, [venueId, router])

  const toggleFreeEvent = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/venues/${venueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ freeEventMode: !venue?.freeEventMode }),
      })
      const data = await res.json()
      if (data.success) setVenue(data.venue)
      else setError(data.error || 'Failed to update')
    } catch { setError('Connection error') }
    finally { setSaving(false) }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-alt flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-600 border-t-transparent" />
      </div>
    )
  }

  if (error || !venue) {
    return (
      <div className="min-h-screen bg-surface-alt flex flex-col items-center justify-center gap-4">
        <p className="text-text-muted">{error || 'Venue not found'}</p>
        <Link href="/admin/venues" className="text-brand-600 text-sm hover:underline">
          ← Back to Venues
        </Link>
      </div>
    )
  }

  const formatCurrency = (amount: number) =>
    `R${amount.toFixed(2)}`

  const timeRemaining = (expiresAt: string) => {
    const remaining = new Date(expiresAt).getTime() - Date.now()
    if (remaining <= 0) return 'Expired'
    const mins = Math.floor(remaining / 60000)
    if (mins < 60) return `${mins}m`
    const hours = Math.floor(mins / 60)
    const m = mins % 60
    return `${hours}h ${m}m`
  }

  return (
    <div className="min-h-screen bg-surface-alt">
      <header className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/admin/venues" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-700 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xs">TC</span>
            </div>
            <span className="font-semibold text-text-primary">{venue.name}</span>
          </Link>
          <Link href="/admin/venues" className="text-sm text-text-muted hover:text-text-primary">
            ← All Venues
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Venue info card */}
        <div className="bg-white rounded-xl border border-border p-6 shadow-sm mb-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-text-primary">{venue.name}</h1>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  venue.status === 'active'
                    ? 'bg-green-50 text-green-700'
                    : 'bg-gray-100 text-gray-600'
                }`}>
                  {venue.status}
                </span>
              </div>
              <p className="text-text-secondary text-sm mb-1">{venue.location || 'No location set'}</p>
              <p className="text-text-muted text-xs font-mono">{venue.routerIp || 'No router configured'}</p>
            </div>
            <div className="flex gap-2">
              <a
                href={`/api/admin/venues/${venue.id}/export`}
                className="px-4 py-2 text-sm font-medium bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition-colors"
                download
              >
                Export CSV
              </a>
              <button
                onClick={toggleFreeEvent}
                disabled={saving}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  venue.freeEventMode ? 'bg-green-500' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    venue.freeEventMode ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-sm text-text-secondary">
                {venue.freeEventMode ? 'Free WiFi — On' : 'Free WiFi — Off'}
              </span>
              <Link
                href="#"
                className="px-4 py-2 text-sm font-medium bg-surface border border-border rounded-lg hover:bg-surface-dark transition-colors"
              >
                Configure Packages
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Active users */}
          <div className="bg-white rounded-xl border border-border p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-text-primary mb-4">
              Active Users{' '}
              <span className="text-sm font-normal text-text-muted">({stats.activeSessions})</span>
            </h2>
            {activeUsers.length === 0 ? (
              <p className="text-sm text-text-muted text-center py-8">
                No active users. Sessions will appear here when users connect.
              </p>
            ) : (
              <div className="space-y-3">
                {activeUsers.map((user) => {
                  const remaining = timeRemaining(user.expiresAt)
                  return (
                    <div key={user.sessionId} className="p-3 rounded-lg bg-surface-alt">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-text-primary">
                          {user.phone || 'Anonymous'}
                        </span>
                        <span className="text-xs font-mono text-text-muted">{user.deviceMac}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-text-muted">
                        <span>{user.packageName}</span>
                        <span>{remaining} remaining</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Revenue stats for this venue */}
          <div className="bg-white rounded-xl border border-border p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-text-primary mb-4">Revenue</h2>
            {stats.revenueToday === 0 && stats.revenueWeek === 0 && stats.revenueMonth === 0 ? (
              <p className="text-sm text-text-muted text-center py-8">
                No revenue yet. Paid sessions will appear here.
              </p>
            ) : (
              <div className="space-y-4">
                {[
                  { label: 'Today', amount: stats.revenueToday },
                  { label: 'This Week', amount: stats.revenueWeek },
                  { label: 'This Month', amount: stats.revenueMonth },
                ].map((stat, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-surface-alt">
                    <div>
                      <p className="text-sm text-text-secondary">{stat.label}</p>
                      <p className="text-lg font-bold text-text-primary">
                        {formatCurrency(stat.amount)}
                      </p>
                    </div>
                    {stat.amount > 0 && (
                      <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
                        +{stat.amount > 0 ? 'Active' : 'No revenue'}
                      </span>
                    )}
                  </div>
                ))}
                <div className="flex items-center justify-between p-3 rounded-lg bg-surface-alt border border-border">
                  <p className="text-sm text-text-secondary">Total Sessions</p>
                  <p className="text-lg font-bold text-text-primary">{stats.totalSessions}</p>
                </div>
              </div>
            )}
          </div>

          {/* Packages */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-border p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-text-primary">Packages</h2>
              <Link
                href="#"
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                Manage Packages →
              </Link>
            </div>
            {packages.length === 0 ? (
              <p className="text-sm text-text-muted text-center py-8">
                No packages configured yet. Add packages for users to purchase.
              </p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="p-4 rounded-xl border border-border bg-surface-alt text-center hover:border-brand-200 transition-colors"
                  >
                    <p className="text-xl font-bold text-brand-600">
                      {pkg.price === 0 ? 'Free' : `R${pkg.price.toFixed(2)}`}
                    </p>
                    <p className="text-sm font-medium text-text-primary mt-1">{pkg.name}</p>
                    <p className="text-xs text-text-muted mt-0.5">
                      {pkg.durationHours >= 24
                        ? `${Math.floor(pkg.durationHours / 24)} days`
                        : `${pkg.durationHours} hour${pkg.durationHours !== 1 ? 's' : ''}`}
                    </p>
                    {pkg.speedLimit && (
                      <span className="inline-block mt-2 text-xs font-medium text-text-muted bg-surface px-2 py-0.5 rounded-full">
                        {pkg.speedLimit}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* All Sessions for this venue */}
        <div className="mt-6 bg-white rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-text-primary mb-4">
            Session History{' '}
            <span className="text-sm font-normal text-text-muted">({stats.totalSessions} total)</span>
          </h2>
          {activeUsers.length === 0 && stats.totalSessions === 0 ? (
            <p className="text-sm text-text-muted text-center py-8">
              No sessions recorded for this venue yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-surface-alt">
                    <th className="text-left px-4 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Phone</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Package</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Started</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Expires</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {activeUsers.map((user) => (
                    <tr key={user.sessionId} className="hover:bg-surface-alt transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-text-primary">{user.phone || 'Anonymous'}</td>
                      <td className="px-4 py-3 text-sm text-text-secondary">{user.packageName}</td>
                      <td className="px-4 py-3 text-sm text-text-muted">
                        {new Date(user.startedAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm text-text-muted">
                        {new Date(user.expiresAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700">
                          Active
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
