import { NextRequest, NextResponse } from 'next/server'

interface Venue {
  id: string
  name: string
  location: string
  status: string
  routerIp: string
  routerUsername: string
  routerPassword?: string
  createdAt?: string
}

// Use global store so all routes share the same data
function getStore(): Map<string, Venue> {
  if ((global as any).__venueStore) {
    return (global as any).__venueStore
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

  const store = new Map<string, Venue>(MOCK_VENUES.map(v => [v.id, v]))
  ;(global as any).__venueStore = store
  return store
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  const store = getStore()

  if (id) {
    const venue = store.get(id)
    if (!venue) {
      return NextResponse.json(
        { success: false, error: 'Venue not found' },
        { status: 404 }
      )
    }
    return NextResponse.json({ success: true, venue })
  }

  const venues = Array.from(store.values())
  return NextResponse.json({ success: true, venues })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const store = getStore()

    const venue: Venue = {
      id: `venue_${Date.now()}`,
      name: body.name || 'New Venue',
      location: body.location || '',
      status: 'active',
      routerIp: body.routerIp || '',
      routerUsername: body.routerUsername || 'admin',
      routerPassword: body.routerPassword || '',
      createdAt: new Date().toISOString(),
    }

    store.set(venue.id, venue)

    return NextResponse.json(
      { success: true, venue, message: 'Venue onboarded successfully' },
      { status: 201 }
    )
  } catch {
    return NextResponse.json(
      { success: false, error: 'Failed to create venue' },
      { status: 500 }
    )
  }
}
