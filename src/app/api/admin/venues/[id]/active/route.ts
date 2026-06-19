import { NextRequest, NextResponse } from 'next/server'
import { getVenueById } from '@/lib/db/venues'
import { createMikroTikClient } from '@/lib/mikrotik'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const venue = await getVenueById(id)

    if (!venue) {
      return NextResponse.json(
        { success: false, error: 'Venue not found' },
        { status: 404 },
      )
    }

    if (!venue.routerIp || !venue.routerUsername) {
      return NextResponse.json({
        success: true,
        activeUsers: [],
        source: 'no-router-configured',
      })
    }

    // If router credentials aren't set, skip MikroTik query
    if (!venue.routerPassword) {
      return NextResponse.json({
        success: true,
        activeUsers: [],
        source: 'no-credentials',
      })
    }

    // Query MikroTik for active hotspot users
    const client = createMikroTikClient({
      host: venue.routerIp,
      username: venue.routerUsername,
      password: venue.routerPassword,
    })

    try {
      const activeUsers = await client.getActiveUsers()
      return NextResponse.json({ success: true, activeUsers, source: 'router' })
    } catch (err) {
      console.error(`[API] Failed to query router ${venue.routerIp}:`, err)
      return NextResponse.json({
        success: true,
        activeUsers: [],
        source: 'router-unreachable',
        error: err instanceof Error ? err.message : String(err),
      })
    }
  } catch (error) {
    console.error('[API] /api/admin/venues/[id]/active error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch active users' },
      { status: 500 },
    )
  }
}
