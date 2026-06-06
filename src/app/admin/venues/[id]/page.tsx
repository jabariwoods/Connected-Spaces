'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

export default function VenueDetailPage() {
  const params = useParams()
  const router = useRouter()
  const venueId = params.id as string

  // Mock venue data
  const venue = {
    id: venueId,
    name: venueId === '1' ? 'Maseru Cafe' : venueId === '2' ? 'Library Hub' : 'Student Hub',
    location: venueId === '1' ? 'Maseru' : venueId === '2' ? 'Roma' : 'Maseru',
    routerIp: `192.168.88.${venueId}`,
    status: 'active' as const,
    welcomeMessage: 'Welcome to our venue! Get connected.',
  }

  const mockActiveUsers = [
    { mac: 'AA:BB:CC:11:22:33', phone: '+266 50 123 456', package: '1 Hour', remaining: '45m', used: '15m' },
    { mac: 'AA:BB:CC:44:55:66', phone: '+266 58 987 654', package: 'Daily', remaining: '5h', used: '3h' },
    { mac: 'AA:BB:CC:77:88:99', phone: '+266 63 456 789', package: '1 Hour', remaining: '12m', used: '48m' },
  ]

  const packages = [
    { name: '1 Hour', price: 'R5', duration: '1 hour', speed: '10Mbps' },
    { name: 'Daily', price: 'R15', duration: '24 hours', speed: '10Mbps' },
    { name: 'Weekly', price: 'R50', duration: '7 days', speed: '20Mbps' },
    { name: 'Monthly', price: 'R100', duration: '30 days', speed: '20Mbps' },
  ]

  useEffect(() => {
    const saved = localStorage.getItem('adminAuth')
    if (!saved) router.push('/admin/login')
  }, [router])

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
          <Link href="/admin/venues" className="text-sm text-text-muted hover:text-text-primary">← All Venues</Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Venue info card */}
        <div className="bg-white rounded-xl border border-border p-6 shadow-sm mb-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-text-primary">{venue.name}</h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700">
                  {venue.status}
                </span>
              </div>
              <p className="text-text-secondary text-sm mb-1">{venue.location}</p>
              <p className="text-text-muted text-xs font-mono">{venue.routerIp}</p>
            </div>
            <div className="flex gap-2">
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
              Active Users <span className="text-sm font-normal text-text-muted">({mockActiveUsers.length})</span>
            </h2>
            <div className="space-y-3">
              {mockActiveUsers.map((user, i) => (
                <div key={i} className="p-3 rounded-lg bg-surface-alt">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-text-primary">{user.phone}</span>
                    <span className="text-xs font-mono text-text-muted">{user.mac}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-text-muted">
                    <span>{user.package}</span>
                    <span>{user.remaining} remaining</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Revenue stats for this venue */}
          <div className="bg-white rounded-xl border border-border p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-text-primary mb-4">Revenue</h2>
            <div className="space-y-4">
              {[
                { label: 'Today', amount: 'R60', change: '+12%' },
                { label: 'This Week', amount: 'R340', change: '+8%' },
                { label: 'This Month', amount: 'R1,240', change: '+15%' },
              ].map((stat, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-surface-alt">
                  <div>
                    <p className="text-sm text-text-secondary">{stat.label}</p>
                    <p className="text-lg font-bold text-text-primary">{stat.amount}</p>
                  </div>
                  <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">{stat.change}</span>
                </div>
              ))}
            </div>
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {packages.map((pkg, i) => (
                <div key={i} className="p-4 rounded-xl border border-border bg-surface-alt text-center hover:border-brand-200 transition-colors">
                  <p className="text-xl font-bold text-brand-600">{pkg.price}</p>
                  <p className="text-sm font-medium text-text-primary mt-1">{pkg.name}</p>
                  <p className="text-xs text-text-muted mt-0.5">{pkg.duration}</p>
                  <span className="inline-block mt-2 text-xs font-medium text-text-muted bg-surface px-2 py-0.5 rounded-full">
                    {pkg.speed}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
