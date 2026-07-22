import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

/**
 * GET /api/admin/venues/[id]/export?format=csv
 *
 * Exports user data for a venue — name, surname, phone, email — as CSV.
 * Same sessions join as the venue detail page, CSV output.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const db = getDb()

    const rows = await db.sql<Record<string, unknown>[]>`
      SELECT u.phone, u.name, u.email,
             s.started_at AS "startedAt", s.expires_at AS "expiresAt", s.status
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.venue_id = ${id}
      ORDER BY s.started_at DESC
      LIMIT 500
    `

    if (rows.length === 0) {
      return NextResponse.json({ success: false, error: 'No data' }, { status: 404 })
    }

    // ponytail: CSV — stdlib string ops, no library needed
    const headers = ['phone', 'name', 'email', 'started_at', 'expires_at', 'status']
    const lines = [headers.join(',')]
    for (const r of rows) {
      lines.push([
        String(r.phone ?? ''),
        `"${String(r.name ?? '').replace(/"/g, '""')}"`,
        String(r.email ?? ''),
        r.startedAt ? new Date(r.startedAt as string).toISOString() : '',
        r.expiresAt ? new Date(r.expiresAt as string).toISOString() : '',
        String(r.status ?? ''),
      ].join(','))
    }

    return new NextResponse(lines.join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="tconnect-users.csv"',
      },
    })
  } catch (error) {
    console.error('[Export CSV]', error)
    return NextResponse.json({ success: false, error: 'Export failed' }, { status: 500 })
  }
}
