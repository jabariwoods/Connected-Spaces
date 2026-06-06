import { NextRequest, NextResponse } from 'next/server'
import { createMikroTikClient } from '@/lib/mikrotik'

interface Session {
  id: string
  phone: string
  packageId: string
  venueId: string
  startedAt: string
  expiresAt: string
  status: string
}

const store = new Map<string, Session>()

export async function POST(request: NextRequest) {
  try {
    const { phone, packageId, venueId } = await request.json()

    if (!phone || !packageId) {
      return NextResponse.json(
        { success: false, error: 'Phone and package are required' },
        { status: 400 }
      )
    }

    // In production: create session in DB
    const session: Session = {
      id: `sess_${Math.random().toString(36).slice(2, 10)}`,
      phone,
      packageId,
      venueId: venueId || 'default',
      startedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      status: 'pending',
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
