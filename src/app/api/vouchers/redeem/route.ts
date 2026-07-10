import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { checkVoucher, remitVoucher as ottRemit } from '@/lib/ott'

/**
 * POST /api/vouchers/redeem
 *
 * Redeems an OTT voucher PIN and credits the user's balance.
 * For full value only — OTT test vouchers don't allow partial redemption.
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

    // Find verified user
    const [userRow] = await db.sql<Record<string, unknown>[]>`
      SELECT id FROM users WHERE phone = ${phone} AND is_verified = true LIMIT 1
    `
    if (!userRow) {
      return NextResponse.json(
        { success: false, error: 'User not found. Verify your phone first.' },
        { status: 404 },
      )
    }
    const userId = String(userRow.id)

    // Validate with OTT API
    const check = await checkVoucher(code)
    if (!check.success) {
      return NextResponse.json(
        { success: false, error: check.message || 'Invalid or already used voucher' },
        { status: 400 },
      )
    }

    const fullValue = check.value || '0'

    // Remit full value on OTT
    // ponytail: unique reference ties to phone so CheckRemitVoucher works on retry
    const phoneClean = phone.replace(/[^a-zA-Z0-9]/g, '').slice(-10)
    const uniqueRef = `ACC_${phoneClean}_${Date.now()}`

    const remit = await ottRemit({
      pin: code,
      amount: fullValue,
      mobile: phone,
      uniqueReference: uniqueRef,
    })

    if (!remit.success) {
      return NextResponse.json(
        { success: false, error: remit.message || 'Redemption failed', errorCode: remit.errorCode },
        { status: 400 },
      )
    }

    // Credit user balance
    await db.sql`
      UPDATE users SET balance = balance + ${fullValue}
      WHERE id = ${userId}
    `

    // Log payment
    await db.sql`
      INSERT INTO payments (user_id, amount, currency, provider, provider_ref, status)
      VALUES (${userId}, ${fullValue}, 'LSL', 'ott_voucher', ${code}, 'completed')
    `

    return NextResponse.json({ success: true, amount: Number(fullValue) })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Voucher Redeem]', message)
    return NextResponse.json(
      { success: false, error: 'Failed to redeem voucher' },
      { status: 500 },
    )
  }
}
