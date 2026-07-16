import { NextRequest, NextResponse } from 'next/server'
import { getVenueById, updateVenue } from '@/lib/db/venues'
import { getDb } from '@/lib/db'
import { packages, sessions, users } from '@/lib/db/schema'
import { eq, and, sql } from 'drizzle-orm'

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

    const db = getDb()

    // Get packages for this venue
    const venuePackages = await db.orm
      .select()
      .from(packages)
      .where(and(
        eq(packages.venueId, id),
        eq(packages.isActive, true),
      ))
      .orderBy(packages.price)

    // Get active sessions for this venue
    const activeSessions = await db.sql<Record<string, unknown>[]>`
      SELECT
        s.id,
        u.phone,
        p.name AS "packageName",
        s.started_at AS "startedAt",
        s.expires_at AS "expiresAt",
        s.device_mac AS "deviceMac"
      FROM sessions s
      LEFT JOIN users u ON u.id = s.user_id
      LEFT JOIN packages p ON p.id = s.package_id
      WHERE s.venue_id = ${id} AND s.status = 'active'
      ORDER BY s.started_at DESC
    `

    // Get total session count for this venue
    const [countResult] = await db.sql<{ count: number }[]>`
      SELECT count(*)::int AS count FROM sessions WHERE venue_id = ${id}
    `

    // Get today's revenue
    const [revenueToday] = await db.sql<{ revenue: string }[]>`
      SELECT COALESCE(SUM(CAST(p.price AS numeric)), 0)::text AS revenue
      FROM sessions s
      JOIN packages p ON p.id = s.package_id
      WHERE s.venue_id = ${id}
        AND s.created_at >= CURRENT_DATE
        AND CAST(p.price AS numeric) > 0
    `

    // Get this week's revenue
    const [revenueWeek] = await db.sql<{ revenue: string }[]>`
      SELECT COALESCE(SUM(CAST(p.price AS numeric)), 0)::text AS revenue
      FROM sessions s
      JOIN packages p ON p.id = s.package_id
      WHERE s.venue_id = ${id}
        AND s.created_at >= date_trunc('week', CURRENT_DATE)
        AND CAST(p.price AS numeric) > 0
    `

    // Get this month's revenue
    const [revenueMonth] = await db.sql<{ revenue: string }[]>`
      SELECT COALESCE(SUM(CAST(p.price AS numeric)), 0)::text AS revenue
      FROM sessions s
      JOIN packages p ON p.id = s.package_id
      WHERE s.venue_id = ${id}
        AND s.created_at >= date_trunc('month', CURRENT_DATE)
        AND CAST(p.price AS numeric) > 0
    `

    return NextResponse.json({
      success: true,
      venue: {
        id: venue.id,
        name: venue.name,
        slug: venue.slug,
        location: venue.location ?? '',
        routerIp: venue.routerIp ?? '',
        routerModel: venue.routerModel ?? '',
        status: venue.isActive ? 'active' : 'inactive',
        branding: venue.branding,
        freeEventMode: venue.freeEventMode,
        freeEventHours: venue.freeEventHours,
        createdAt: venue.createdAt.toISOString(),
      },
      packages: venuePackages.map(p => ({
        id: p.id,
        name: p.name,
        price: Number(p.price),
        durationHours: p.durationHours,
        speedLimit: p.speedLimit ?? '',
        isActive: p.isActive,
      })),
      activeUsers: activeSessions.map((s: any) => ({
        sessionId: s.id,
        phone: s.phone ?? '',
        packageName: s.packageName ?? '',
        startedAt: s.startedAt instanceof Date ? s.startedAt.toISOString() : String(s.startedAt),
        expiresAt: s.expiresAt instanceof Date ? s.expiresAt.toISOString() : String(s.expiresAt),
        deviceMac: s.deviceMac ?? '',
      })),
      stats: {
        totalSessions: countResult?.count ?? 0,
        activeSessions: activeSessions.length,
        revenueToday: Number(revenueToday?.revenue ?? 0),
        revenueWeek: Number(revenueWeek?.revenue ?? 0),
        revenueMonth: Number(revenueMonth?.revenue ?? 0),
      },
    })
  } catch (error) {
    console.error('[API] /api/admin/venues/[id] error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch venue details' },
      { status: 500 },
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const body = await request.json()

    const allowed = ['freeEventMode', 'freeEventHours'] as const
    const update: Record<string, unknown> = {}
    for (const key of allowed) {
      if (body[key] !== undefined) update[key] = body[key]
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid fields to update' },
        { status: 400 },
      )
    }

    const updated = await updateVenue(id, update)
    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Venue not found' },
        { status: 404 },
      )
    }

    return NextResponse.json({
      success: true,
      venue: {
        id: updated.id,
        name: updated.name,
        slug: updated.slug,
        location: updated.location ?? '',
        routerIp: updated.routerIp ?? '',
        routerModel: updated.routerModel ?? '',
        status: updated.isActive ? 'active' : 'inactive',
        branding: updated.branding,
        freeEventMode: updated.freeEventMode,
        freeEventHours: updated.freeEventHours,
        createdAt: updated.createdAt.toISOString(),
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[API] PATCH /api/admin/venues/[id] error:', message)
    return NextResponse.json(
      { success: false, error: 'Failed to update venue' },
      { status: 500 },
    )
  }
}
