import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

/**
 * GET /api/users/balance?phone=%2B266...
 *
 * Returns the user's current balance. Used by the payment page
 * to show available credit and enable/disable the credit-pay button.
 */
export async function GET(request: NextRequest) {
  const phone = request.nextUrl.searchParams.get('phone')

  if (!phone) {
    return NextResponse.json(
      { success: false, error: 'Phone parameter is required' },
      { status: 400 },
    )
  }

  try {
    const db = getDb()
    const [user] = await db.sql<Record<string, unknown>[]>`
      SELECT CAST(COALESCE(balance, 0) AS numeric) AS balance
      FROM users
      WHERE phone = ${phone}
      LIMIT 1
    `

    return NextResponse.json({
      success: true,
      balance: Number(user?.balance || 0),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Balance API]', message)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch balance' },
      { status: 500 },
    )
  }
}
