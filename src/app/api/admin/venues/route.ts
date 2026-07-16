import { NextRequest, NextResponse } from 'next/server'
import { listVenues } from '@/lib/db/venues'
import { getDb } from '@/lib/db'
import { sessions } from '@/lib/db/schema'
import { eq, sql } from 'drizzle-orm'

export async function GET(_request: NextRequest) {
  try {
    const db = getDb()
    const venues = await listVenues()

    // Get active session counts per venue
    const activeCounts = await db.orm
      .select({
        venueId: sessions.venueId,
        count: sql<number>`count(*)::int`,
      })
      .from(sessions)
      .where(eq(sessions.status, 'active'))
      .groupBy(sessions.venueId)

    const countMap = new Map(activeCounts.map(r => [r.venueId, r.count]))

    const result = venues.map(v => ({
      id: v.id,
      name: v.name,
      slug: v.slug,
      location: v.location ?? '',
      status: v.isActive ? 'active' : 'inactive',
      routerIp: v.routerIp ?? '',
      activeSessions: countMap.get(v.id) ?? 0,
      infoRequired: v.infoRequired,
      freeEventMode: v.freeEventMode,
      createdAt: v.createdAt.toISOString(),
    }))

    return NextResponse.json({ success: true, venues: result })
  } catch (error) {
    console.error('[API] /api/admin/venues error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch venues' },
      { status: 500 },
    )
  }
}
