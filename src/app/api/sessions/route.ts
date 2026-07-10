import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const db = getDb()
    const sessionId = request.nextUrl.searchParams.get('sessionId')

    // ponytail: if sessionId provided, return single session
    if (sessionId) {
      const { getSessionById } = await import('@/lib/session-store')
      const session = await getSessionById(sessionId)
      if (!session) {
        return NextResponse.json({ success: false, error: 'Session not found' }, { status: 404 })
      }
      return NextResponse.json({ success: true, session })
    }

    const rows = await db.sql<Record<string, unknown>[]>`
      SELECT
        s.id,
        u.phone,
        s.user_id AS "userId",
        s.package_id AS "packageId",
        p.name AS "packageName",
        s.venue_id AS "venueId",
        v.name AS "venueName",
        s.device_mac AS "deviceMac",
        s.started_at AS "startedAt",
        s.expires_at AS "expiresAt",
        s.status,
        CASE WHEN CAST(p.price AS numeric) = 0 THEN true ELSE false END AS "isFree",
        CAST(p.price AS numeric) AS amount
      FROM sessions s
      LEFT JOIN users u ON u.id = s.user_id
      LEFT JOIN packages p ON p.id = s.package_id
      LEFT JOIN venues v ON v.id = s.venue_id
      ORDER BY s.created_at DESC
      LIMIT 100
    `

    const sessions = rows.map((r: any) => ({
      id: r.id,
      phone: r.phone ?? '',
      userId: r.userId,
      packageId: r.packageId,
      packageName: r.packageName ?? '',
      venueId: r.venueId,
      venueName: r.venueName ?? '',
      deviceMac: r.deviceMac ?? null,
      startedAt: r.startedAt instanceof Date ? r.startedAt.toISOString() : String(r.startedAt),
      expiresAt: r.expiresAt instanceof Date ? r.expiresAt.toISOString() : String(r.expiresAt),
      status: r.status,
      isFree: Boolean(r.isFree),
      amount: Number(r.amount) || 0,
    }))

    return NextResponse.json({ success: true, sessions })
  } catch (error) {
    console.error('[API] /api/sessions error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch sessions' },
      { status: 500 },
    )
  }
}
