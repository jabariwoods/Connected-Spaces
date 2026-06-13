import { NextRequest, NextResponse } from 'next/server'
import { createSession, updateSessionStatus } from '@/lib/session-store'
import { createMikroTikClient } from '@/lib/mikrotik'
import { listVenues } from '@/lib/db/venues'

export async function POST(request: NextRequest) {
  try {
    const { phone, packageId, duration } = await request.json()

    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'Phone number is required' },
        { status: 400 },
      )
    }

    const allVenues = await listVenues()
    // Find the first active venue that is reachable via the WireGuard tunnel (10.0.0.x)
    // This ensures the router API is reachable from the VPS
    const venue = allVenues.find(v => v.isActive && v.routerIp?.startsWith('10.0.0.')) ||
                  allVenues.find(v => v.isActive) ||
                  allVenues[0]

    if (!venue) {
      return NextResponse.json(
        { success: false, error: 'No active venue available' },
        { status: 400 },
      )
    }

    const durationSeconds = duration || 1800

    // Create session in DB
    const session = await createSession({
      phone,
      packageId: packageId || 'free_trial',
      venueId: venue.id,
      durationSeconds,
      status: 'pending',
    })

    // Authorize on MikroTik
    const client = createMikroTikClient({
      host: venue.routerIp || '',
      username: venue.routerUsername || 'admin',
      password: venue.routerPassword || '',
    })

    const result = await client.authorizeUser({
      macAddress: 'auto',
      durationSeconds,
      userId: session.id,
    })

    if (result.success) {
      const updated = await updateSessionStatus(session.id, 'active')
      if (updated) Object.assign(session, updated)
      return NextResponse.json({ success: true, session })
    } else {
      return NextResponse.json(
        { success: false, error: 'Failed to authorize on router. Check venue configuration.' },
        { status: 500 },
      )
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('Free session error:', message)
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 },
    )
  }
}
