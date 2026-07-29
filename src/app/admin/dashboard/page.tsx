'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalVenues: 0,
    activeSessions: 0,
    todayRevenue: 0,
    totalUsers: 0,
  })
  const [recentSessions, setRecentSessions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const saved = localStorage.getItem('adminAuth')
    if (!saved) {
      router.push('/admin/login')
      return
    }

    Promise.all([
      fetch('/api/admin/venues').then(r => r.json()),
      fetch('/api/sessions').then(r => r.json()),
    ])
      .then(([venuesData, sessionsData]) => {
        const venues = venuesData.success ? venuesData.venues : []
        const sessions = sessionsData.success ? sessionsData.sessions : []

        const activeSessions = sessions.filter((s: any) => s.status === 'active').length
        const revenue = sessions
          .filter((s: any) => !s.isFree)
          .reduce((sum: number, s: any) => sum + (parseFloat(s.amount) || 0), 0)

        setStats({
          totalVenues: venues.length,
          activeSessions,
          todayRevenue: revenue,
          totalUsers: sessions.length,
        })

        setRecentSessions(
          sessions.slice(-10).reverse().map((s: any) => ({
            ...s,
            venue: s.venueName || 'Unknown',
          }))
        )
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [router])

  const handleLogout = () => {
    localStorage.removeItem('adminAuth')
    router.push('/admin/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-alt flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface-alt">
      <header className="bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/admin/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-brand-500 to-brand-700 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xs">TC</span>
            </div>
            <span className="font-semibold text-text-primary">T Connect Admin</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm">
            <Link href="/admin/dashboard" className="font-medium text-brand-600">Dashboard</Link>
            <Link href="/admin/venues" className="text-text-secondary hover:text-text-primary">Venues</Link>
          </nav>
          <button onClick={handleLogout} className="text-sm text-text-muted hover:text-text-primary">
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-text-primary mb-6">Dashboard</h1>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Venues', value: String(stats.totalVenues), color: 'brand' },
            { label: 'Active Sessions', value: String(stats.activeSessions), color: 'green' },
            { label: "Today's Revenue", value: `M${stats.todayRevenue}`, color: 'amber' },
            { label: 'Total Users', value: String(stats.totalUsers), color: 'indigo' },
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-xl border border-border p-5 shadow-sm">
              <p className={`text-3xl font-bold ${
                stat.color === 'brand' ? 'text-brand-600' :
                stat.color === 'green' ? 'text-green-600' :
                stat.color === 'amber' ? 'text-amber-600' : 'text-indigo-600'
              }`}>{stat.value}</p>
              <p className="text-sm text-text-muted mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-xl border border-border p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-text-primary mb-4">Recent Sessions</h2>
            {recentSessions.length === 0 ? (
              <p className="text-sm text-text-muted text-center py-8">No sessions yet. When users connect, they&apos;ll appear here.</p>
            ) : (
              <div className="space-y-3">
                {recentSessions.map((s, i) => (
                  <div key={s.id || i} className="flex items-center justify-between p-3 rounded-lg bg-surface-alt hover:bg-surface-dark transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">{s.phone || 'Anonymous'}</p>
                      <p className="text-xs text-text-muted">{s.venue} · {new Date(s.startedAt || Date.now()).toLocaleTimeString()}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-text-secondary">{s.isFree ? 'Free' : `M${s.amount || 0}`}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        s.status === 'active'
                          ? 'bg-green-50 text-green-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {s.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-border p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-text-primary mb-4">Quick Actions</h2>
              <div className="space-y-3">
                <Link
                  href="/admin/venues/new"
                  className="block w-full text-center py-2.5 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 transition-colors text-sm"
                >
                  Onboard New Venue
                </Link>
                <Link
                  href="/admin/venues"
                  className="block w-full text-center py-2.5 bg-surface text-text-primary font-medium rounded-lg border border-border hover:bg-surface-dark transition-colors text-sm"
                >
                  View All Venues
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-border p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-text-primary mb-4">Revenue</h2>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">Today</span>
                  <span className="font-medium text-text-primary">R{stats.todayRevenue}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">This Week</span>
                  <span className="font-medium text-text-primary">R{stats.todayRevenue}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">This Month</span>
                  <span className="font-medium text-text-primary">R{stats.todayRevenue}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
