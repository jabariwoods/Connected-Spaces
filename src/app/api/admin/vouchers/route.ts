import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { randomBytes } from 'crypto'

/**
 * POST /api/admin/vouchers
 *
 * Generate and store N brand-new T-Connect vouchers.
 * Body: { count: 10, value: 20.00 }
 * Returns: array of { code, value }
 */
export async function POST(request: NextRequest) {
  try {
    const { count = 10, value = '10.00' } = await request.json()
    const db = getDb()

    const vouchers: { code: string; value: string }[] = []
    for (let i = 0; i < Math.min(count, 50); i++) {
      // ponytail: 16-char alphanumeric, no lookalikes (0/O, 1/I/L)
      const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
      let code = ''
      const bytes = randomBytes(16)
      for (let j = 0; j < 12; j++) {
        code += chars[bytes[j] % chars.length]
      }

      await db.sql`
        INSERT INTO vouchers (code, value)
        VALUES (${code}, ${value})
      `
      vouchers.push({ code, value })
    }

    return NextResponse.json({ success: true, count: vouchers.length, vouchers })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Admin Vouchers]', message)
    return NextResponse.json({ success: false, error: 'Failed to generate vouchers' }, { status: 500 })
  }
}

/**
 * GET /api/admin/vouchers
 *
 * List all vouchers with their usage status.
 */
export async function GET() {
  try {
    const db = getDb()
    const rows = await db.sql<Record<string, unknown>[]>`
      SELECT code, value, is_used, used_at, created_at
      FROM vouchers
      ORDER BY created_at DESC
      LIMIT 100
    `
    return NextResponse.json({
      success: true,
      vouchers: rows.map(r => ({
        code: r.code,
        value: Number(r.value),
        isUsed: Boolean(r.is_used),
        usedAt: r.used_at ? new Date(r.used_at as Date).toISOString() : null,
        createdAt: new Date(r.created_at as Date).toISOString(),
      })),
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Failed to list vouchers' }, { status: 500 })
  }
}
