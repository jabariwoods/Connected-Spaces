import { NextRequest, NextResponse } from 'next/server'
import { createMikroTikClient } from '@/lib/mikrotik'

interface Venue {
  id: string
  name: string
  location: string
  routerIp: string
  routerUsername: string
  routerPassword?: string
  status: string
  createdAt?: string
}

const MOCK_VENUES: Venue[] = [
  {
    id: 'venue_office',
    name: 'T Connect Office',
    location: 'Maseru, Lesotho',
    routerIp: '192.168.88.1',
    routerUsername: 'admin',
    routerPassword: '',
    status: 'active',
    createdAt: '2026-05-28T08:00:00.000Z',
  },
  {
    id: 'venue_makoanyane',
    name: 'Makoanyane Square',
    location: 'Maseru, Lesotho',
    routerIp: '192.168.88.2',
    routerUsername: 'admin',
    routerPassword: '',
    status: 'active',
    createdAt: '2026-06-01T10:00:00.000Z',
  },
  {
    id: 'venue_cafe',
    name: 'Cafe Basi',
    location: 'Maseru, Lesotho',
    routerIp: '192.168.88.3',
    routerUsername: 'admin',
    routerPassword: '',
    status: 'active',
    createdAt: '2026-06-02T09:00:00.000Z',
  },
  {
    id: 'venue_pioneer',
    name: 'Pioneer Mall',
    location: 'Maseru West',
    routerIp: '192.168.88.4',
    routerUsername: 'admin',
    routerPassword: '',
    status: 'active',
    createdAt: '2026-06-03T14:00:00.000Z',
  },
  {
    id: 'venue_library',
    name: 'Library Hub',
    location: 'Maseru, Lesotho',
    routerIp: '192.168.88.5',
    routerUsername: 'admin',
    routerPassword: '',
    status: 'coming_soon',
    createdAt: '2026-06-04T11:00:00.000Z',
  },
]

const venueStore = new Map<string, Venue>(MOCK_VENUES.map(v => [v.id, v]))

;(global as any).__venueStore = venueStore

export async function POST(request: NextRequest) {
  try {
    const { phone, packageId, duration } = await request.json()

    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'Phone number is required' },
        { status: 400 }
      )
    }

    const venues = Array.from(venueStore.values())
    const venue = venues.find(v => v.status === 'active') || venues[0]

    if (!venue) {
      return NextResponse.json(
        { success: false, error: 'No active venue available' },
        { status: 400 }
      )
    }

    const session = {
      id: `sess_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`,
      phone,
      packageId: packageId || 'free',
      packageName: 'Free Trial',
      venueId: venue.id,
      venueName: venue.name,
      startedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + (duration || 1800) * 1000).toISOString(),
      status: 'active',
      isFree: true,
      amount: 0,
    }

    const client = createMikroTikClient({
      host: venue.routerIp,
      username: venue.routerUsername,
      password: venue.routerPassword || '',
    })

    const result = await client.authorizeUser({
      macAddress: 'auto',
      durationSeconds: duration || 1800,
      userId: session.id,
    })

    if (result.success) {
      return NextResponse.json({ success: true, session })
    } else {
      return NextResponse.json(
        { success: false, error: 'Failed to authorize on router. Check venue configuration.' },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('Free session error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to start session' },
      { status: 500 }
    )
  }
}
