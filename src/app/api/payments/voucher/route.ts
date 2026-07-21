import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

/**
 * POST /api/payments/voucher
 *
 * Redeem a T-Connect voucher, credit to user balance.
 * Body: { code, phone }
 */
export async function POST(request: NextRequest) {
  try {
    const { code, phone } = await request.json()
    if (!code || !phone) {
      return NextResponse.json({ success: false, error: 'Code and phone required' }, { status: 400 })
    }

    const db = getDb()

    // ponytail: atomic lock — mark used only if it was unused
    const [voucher] = await db.sql<Record<string, unknown>[]>`
      UPDATE vouchers
      SET is_used = true, used_at = now()
      WHERE code = ${code} AND is_used = false
      RETURNING value
    `

    if (!voucher) {
      return NextResponse.json({ success: false, error: 'Invalid or already used voucher' }, { status: 400 })
    }

    const value = String(voucher.value)

    // Find or create user
    const [userRow] = await db.sql<Record<string, unknown>[]>`
      SELECT id FROM users WHERE phone = ${phone} LIMIT 1
    `
    if (!userRow) {
      return NextResponse.json({ success: false, error: 'User not found. Login first.' }, { status: 404 })
    }

    await db.sql`
      UPDATE users SET balance = balance + ${value}
      WHERE id = ${String(userRow.id)}
    `

    await db.sql`
      INSERT INTO payments (user_id, amount, currency, provider, provider_ref, status)
      VALUES (${String(userRow.id)}, ${value}, 'LSL', 'tconnect_voucher', ${code}, 'completed')
    `

    return NextResponse.json({ success: true, amount: Number(value) })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Voucher Redeem]', message)
    return NextResponse.json({ success: false, error: 'Redemption failed' }, { status: 500 })
  }
}
