import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ venueId: string }> },
) {
  try {
    const { venueId } = await params
    const db = getDb()

    const rows = await db.sql<Record<string, unknown>[]>`
      SELECT
        p.id,
        p.name,
        p.duration_hours AS "durationHours",
        CAST(p.price AS numeric) AS price,
        p.speed_limit AS "speed",
        p.is_active AS "isActive",
        p.venue_id AS "venueId",
        v.name AS "venueName"
      FROM packages p
      LEFT JOIN venues v ON v.id = p.venue_id
      WHERE p.is_active = true AND p.venue_id = ${venueId}
      ORDER BY CAST(p.price AS numeric) ASC
    `

    const packages = rows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      duration: Number(row.durationHours) * 3600,
      price: Number(row.price),
      speed: String(row.speed ?? '5 Mbps'),
      venueId: String(row.venueId),
      venueName: String(row.venueName ?? ''),
      isFree: Number(row.price) === 0,
      popular: row.name === '1 Day' || row.name === '1 Week',
    }))

    return NextResponse.json({ success: true, venueId, packages })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Packages API] Error:', message)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch packages' },
      { status: 500 },
    )
  }
}
