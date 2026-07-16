'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface Venue {
  id: string
  name: string
  location: string
  status: string
  routerIp: string
  activeSessions: number
  infoRequired: boolean
  freeEventMode: boolean
}

export default function VenuesPage() {
  const [venues, setVenues] = useState<Venue[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const saved = localStorage.getItem('adminAuth')
    if (!saved) {
      router.push('/admin/login')
      return
    }

    fetch('/api/admin/venues')
      .then(r => r.json())
      .then(data => {
        if (data.success) setVenues(data.venues)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [router])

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
            <span className="font-semibold text-text-primary">Venues</span>
          </Link>
          <Link href="/admin/dashboard" className="text-sm text-text-muted hover:text-text-primary">← Back</Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-text-primary">Venues</h1>
          <Link
            href="/admin/venues/new"
            className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
          >
            + Add Venue
          </Link>
        </div>

        {venues.length === 0 ? (
          <div className="bg-white rounded-xl border border-border shadow-sm p-12 text-center">
            <p className="text-text-muted mb-4">No venues yet.</p>
            <Link
              href="/admin/venues/new"
              className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
            >
              Onboard Your First Venue
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-surface-alt">
                    <th className="text-left px-6 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Name</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Location</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Mode</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Active Sessions</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Status</th>
                    <th className="text-left px-6 py-3 text-xs font-medium text-text-muted uppercase tracking-wider">Router IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {venues.map((v) => (
                    <tr
                      key={v.id}
                      className="hover:bg-surface-alt cursor-pointer transition-colors"
                      onClick={() => router.push(`/admin/venues/${v.id}`)}
                    >
                      <td className="px-6 py-4 text-sm font-medium text-text-primary">{v.name}</td>
                      <td className="px-6 py-4 text-sm text-text-secondary">{v.location}</td>
                      <td className="px-6 py-4">
                        {v.freeEventMode ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700">
                            Event Free
                          </span>
                        ) : v.infoRequired ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                            Free
                          </span>
                        ) : (
                          <span className="text-sm text-text-muted">Paid</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-text-primary">{v.activeSessions}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700">
                          {v.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-text-muted font-mono">{v.routerIp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
