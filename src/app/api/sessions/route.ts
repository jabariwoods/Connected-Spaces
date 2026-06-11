import { NextRequest, NextResponse } from 'next/server'
import { getSessions, getSessionById, getSessionsByPhone, createSession, updateSessionStatus } from '@/lib/session-store'
import { createMikroTikClient } from '@/lib/mikrotik'

export async function POST(request: NextRequest) {
  try {
    const { phone, packageId, venueId, deviceMac } = await request.json()

    if (!phone || !packageId) {
      return NextResponse.json(
        { success: false, error: 'Phone and package are required' },
        { status: 400 },
      )
    }

    // Create session in DB
    const session = await createSession({
      phone,
      packageId,
      venueId,
      deviceMac,
      durationSeconds: 3600,
      status: 'pending',
    })

    // Authorize on MikroTik router if venue has one
    if (session.venueId) {
      try {
        const client = createMikroTikClient({
          host: process.env.MIKROTIK_HOST || '192.168.88.1',
          username: process.env.MIKROTIK_USERNAME || 'admin',
          password: process.env.MIKROTIK_PASSWORD || '',
        })

        const result = await client.authorizeUser({
          macAddress: deviceMac || 'auto',
          durationSeconds: 3600,
          userId: session.id,
        })

        if (result.success) {
          const updated = await updateSessionStatus(session.id, 'active')
          if (updated) Object.assign(session, updated)
        }
      } catch (err) {
        console.error('MikroTik authorization failed (session still created):', err)
        // Session is still created — just not active on the router yet
      }
    } else {
      // No venue — activate directly
      const updated = await updateSessionStatus(session.id, 'active')
      if (updated) Object.assign(session, updated)
    }

    return NextResponse.json({ success: true, session })
  } catch (error) {
    console.error('Session create error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create session' },
      { status: 500 },
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const phone = searchParams.get('phone')
    const sessionId = searchParams.get('sessionId')

    if (sessionId) {
      const session = await getSessionById(sessionId)
      if (!session) {
        return NextResponse.json(
          { success: false, error: 'Session not found' },
          { status: 404 },
        )
      }
      return NextResponse.json({ success: true, session })
    }

    if (phone) {
      const sessions = await getSessionsByPhone(phone)
      return NextResponse.json({ success: true, sessions })
    }

    const allSessions = await getSessions()
    return NextResponse.json({ success: true, sessions: allSessions })
  } catch (error) {
    console.error('Session get error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve sessions' },
      { status: 500 },
    )
  }
}
