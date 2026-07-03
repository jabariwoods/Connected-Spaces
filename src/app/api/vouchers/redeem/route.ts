import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

/**
 * POST /api/vouchers/redeem
 *
 * Validates a voucher code and credits the user's balance.
 * Atomic claim — concurrent requests won't double-spend.
 */
export async function POST(request: NextRequest) {
  try {
    const { code, phone } = await request.json()
    if (!code || !phone) {
      return NextResponse.json(
        { success: false, error: 'Code and phone are required' },
        { status: 400 },
      )
    }

    const db = getDb()

    // Find user
    const [userRow] = await db.sql<Record<string, unknown>[]>`
      SELECT id FROM users WHERE phone = ${phone} LIMIT 1
    `
    if (!userRow) {
      return NextResponse.json(
        { success: false, error: 'User not found. Verify your phone first.' },
        { status: 404 },
      )
    }
    const userId = String(userRow.id)

    // Atomic claim: UPDATE returns row only if code is unused
    // ponytail: row-level lock on vouchers row via UPDATE ... WHERE is_used = false.
    // Fine for single instances. Add explicit SELECT ... FOR UPDATE if contention appears.
    const [voucher] = await db.sql<Record<string, unknown>[]>`
      UPDATE vouchers
      SET is_used = true, used_at = now(), used_by = ${userId}
      WHERE code = ${code} AND is_used = false
      RETURNING id, code, CAST(value AS numeric) AS value
    `

    if (!voucher) {
      return NextResponse.json(
        { success: false, error: 'Invalid or already used voucher' },
        { status: 400 },
      )
    }
    const voucherValue = String(voucher.value)

    // Credit user
    await db.sql`
      UPDATE users SET balance = balance + ${voucherValue}
      WHERE id = ${userId}
    `

    // Log payment
    await db.sql`
      INSERT INTO payments (user_id, amount, currency, provider, provider_ref, status)
      VALUES (${userId}, ${voucherValue}, 'LSL', 'voucher', ${code}, 'completed')
    `

    return NextResponse.json({ success: true, amount: Number(voucherValue) })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Voucher Redeem]', message)
    return NextResponse.json(
      { success: false, error: 'Failed to redeem voucher' },
      { status: 500 },
    )
  }
}
