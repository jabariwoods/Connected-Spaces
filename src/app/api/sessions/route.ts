import { NextRequest, NextResponse } from 'next/server'
import { createMikroTikClient } from '@/lib/mikrotik'

interface Session {
  id: string
  phone: string
  packageId: string
  packageName: string
  venueId: string
  venueName: string
  startedAt: string
  expiresAt: string
  status: string
  isFree: boolean
  amount: number
}

const VENUES = [
  { id: 'venue_office', name: 'T Connect Office' },
  { id: 'venue_makoanyane', name: 'Makoanyane Square' },
  { id: 'venue_cafe', name: 'Cafe Basi' },
  { id: 'venue_pioneer', name: 'Pioneer Mall' },
]

const PACKAGES = [
  { id: 'free_trial', name: 'Free Trial', price: 0, isFree: true },
  { id: '1hr', name: '1 Hour', price: 5, isFree: false },
  { id: 'daily', name: 'Daily', price: 15, isFree: false },
  { id: 'weekly', name: 'Weekly', price: 50, isFree: false },
]

function randomPhone(): string {
  const prefixes = ['+26650', '+26651', '+26652', '+26653', '+26658']
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)]
  const suffix = String(Math.floor(10000 + Math.random() * 90000))
  return prefix + suffix
}

function hoursAgo(n: number): string {
  return new Date(Date.now() - n * 3600000).toISOString()
}

function hoursFromNow(n: number): string {
  return new Date(Date.now() + n * 3600000).toISOString()
}

function generateMockSessions(): Session[] {
  const sessions: Session[] = []
  let id = 0

  // Active sessions (6)
  const activePhones = [
    { phone: '+26650123456', venue: VENUES[0] },
    { phone: '+26650234567', venue: VENUES[1] },
    { phone: '+26650345678', venue: VENUES[2] },
    { phone: '+26650456789', venue: VENUES[0] },
    { phone: '+26650567890', venue: VENUES[1] },
    { phone: '+26650678901', venue: VENUES[3] },
  ]

  for (const { phone, venue } of activePhones) {
    const pkg = PACKAGES[Math.floor(Math.random() * 4)]
    const hoursBack = Math.floor(Math.random() * 4)
    sessions.push({
      id: `sess_active_${id++}`,
      phone,
      packageId: pkg.id,
      packageName: pkg.name,
      venueId: venue.id,
      venueName: venue.name,
      startedAt: hoursAgo(hoursBack),
      expiresAt: hoursFromNow(24 - hoursBack),
      status: 'active',
      isFree: pkg.isFree,
      amount: pkg.price,
    })
  }

  // Recent expired sessions (10)
  const expiredNames = [
    '+26650789012', '+26650890123', '+26650901234',
    '+26650111222', '+26650222333', '+26650333444',
    '+26650444555', '+26650555666', '+26650666777',
    '+26650777888',
  ]

  for (let i = 0; i < 10; i++) {
    const venue = VENUES[i % VENUES.length]
    const pkg = PACKAGES[i % 4]
    const daysAgo = Math.floor(Math.random() * 7) + 1
    sessions.push({
      id: `sess_expired_${id++}`,
      phone: expiredNames[i],
      packageId: pkg.id,
      packageName: pkg.name,
      venueId: venue.id,
      venueName: venue.name,
      startedAt: hoursAgo(daysAgo * 24),
      expiresAt: hoursAgo((daysAgo * 24) - 1),
      status: 'expired',
      isFree: pkg.isFree,
      amount: pkg.price,
    })
  }

  // Expiring soon (2)
  sessions.push({
    id: `sess_expiring_${id++}`,
    phone: '+26650100001',
    packageId: '1hr',
    packageName: '1 Hour',
    venueId: VENUES[0].id,
    venueName: VENUES[0].name,
    startedAt: hoursAgo(0.5),
    expiresAt: hoursFromNow(0.5),
    status: 'active',
    isFree: false,
    amount: 5,
  })

  sessions.push({
    id: `sess_expiring_${id++}`,
    phone: '+26650100002',
    packageId: 'free_trial',
    packageName: 'Free Trial',
    venueId: VENUES[2].id,
    venueName: VENUES[2].name,
    startedAt: hoursAgo(0.25),
    expiresAt: hoursFromNow(0.25),
    status: 'active',
    isFree: true,
    amount: 0,
  })

  return sessions
}

const store = new Map<string, Session>()

// Seed with mock data on module load
const MOCK_SESSIONS = generateMockSessions()
for (const s of MOCK_SESSIONS) {
  store.set(s.id, s)
}

export async function POST(request: NextRequest) {
  try {
    const { phone, packageId, venueId } = await request.json()

    if (!phone || !packageId) {
      return NextResponse.json(
        { success: false, error: 'Phone and package are required' },
        { status: 400 }
      )
    }

    const pkg = PACKAGES.find(p => p.id === packageId) || PACKAGES[0]
    const venue = VENUES.find(v => v.id === venueId) || VENUES[0]

    const session: Session = {
      id: `sess_${Math.random().toString(36).slice(2, 10)}`,
      phone,
      packageId,
      packageName: pkg.name,
      venueId: venueId || venue.id,
      venueName: venue.name,
      startedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      status: 'pending',
      isFree: pkg.isFree,
      amount: pkg.price,
    }

    store.set(session.id, session)

    // In production: authorize on MikroTik router
    if (venueId) {
      const client = createMikroTikClient({
        host: process.env.MIKROTIK_HOST || '192.168.88.1',
        username: process.env.MIKROTIK_USERNAME || 'admin',
        password: process.env.MIKROTIK_PASSWORD || '',
      })

      const result = await client.authorizeUser({
        macAddress: 'auto',
        durationSeconds: 3600,
        userId: session.id,
      })

      if (result.success) {
        session.status = 'active'
        store.set(session.id, session)
      }
    } else {
      // No venue — mock activate
      session.status = 'active'
      store.set(session.id, session)
    }

    return NextResponse.json({ success: true, session })
  } catch (error) {
    console.error('Session create error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create session' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const phone = searchParams.get('phone')
  const sessionId = searchParams.get('sessionId')

  if (sessionId) {
    const session = store.get(sessionId)
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      )
    }
    return NextResponse.json({ success: true, session })
  }

  if (phone) {
    const sessions = Array.from(store.values()).filter(
      (s) => s.phone === phone
    )
    return NextResponse.json({ success: true, sessions })
  }

  const allSessions = Array.from(store.values())
  return NextResponse.json({ success: true, sessions: allSessions })
}
