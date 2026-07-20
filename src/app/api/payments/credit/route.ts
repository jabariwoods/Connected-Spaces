import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { createSession, updateSessionStatus } from '@/lib/session-store'
import { createMikroTikClient } from '@/lib/mikrotik'
import { listVenues } from '@/lib/db/venues'

/**
 * POST /api/payments/credit
 *
 * Pays for a package using the user's stored balance.
 * Atomic deduction + session creation — mirrors the MoPay callback flow.
 */
export async function POST(request: NextRequest) {
  try {
    const { phone, packageId, duration, deviceMac } = await request.json()

    if (!phone || !packageId) {
      return NextResponse.json(
        { success: false, error: 'Phone and package are required' },
        { status: 400 },
      )
    }

    const db = getDb()

    // 1. Look up user and package
    const [user] = await db.sql<Record<string, unknown>[]>`
      SELECT id, CAST(balance AS numeric) AS balance
      FROM users WHERE phone = ${phone} LIMIT 1
    `
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }
    const userId = String(user.id)

    const [pkg] = await db.sql<Record<string, unknown>[]>`
      SELECT id, CAST(price AS numeric) AS price
      FROM packages WHERE id = ${packageId} LIMIT 1
    `
    if (!pkg) {
      return NextResponse.json({ success: false, error: 'Package not found' }, { status: 404 })
    }

    const balance = Number(user.balance)
    const price = Number(pkg.price)

    if (balance < price) {
      return NextResponse.json(
        {
          success: false,
          error: `Insufficient balance. You have R${balance.toFixed(2)}, need R${price.toFixed(2)}`,
          balance,
          required: price,
        },
        { status: 400 },
      )
    }

    // 2. Atomic deduction — UPDATE returns row only if balance >= price
    const priceStr = String(price)
    const [updated] = await db.sql<Record<string, unknown>[]>`
      UPDATE users SET balance = balance - ${priceStr}
      WHERE id = ${userId} AND balance >= ${priceStr}
      RETURNING CAST(balance AS numeric) AS balance
    `
    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Balance deduction failed. Try again.' },
        { status: 500 },
      )
    }

    // 3. Find venue
    const allVenues = await listVenues()
    const venue = allVenues.find((v) => v.isActive && v.routerIp?.startsWith('10.0.0.')) ||
                  allVenues.find((v) => v.isActive) ||
                  allVenues[0]

    if (!venue) {
      // ponytail: refund user if no venue — rare edge case, but money path
      await db.sql`
        UPDATE users SET balance = balance + ${priceStr}
        WHERE id = ${userId}
      `
      return NextResponse.json(
        { success: false, error: 'No active venue available. Amount refunded.' },
        { status: 400 },
      )
    }

    // 4. Create session
    const session = await createSession({
      phone,
      packageId,
      venueId: venue.id,
      durationSeconds: duration || 86400,
      status: 'pending',
    })

    // 5. Authorize on MikroTik
    const client = createMikroTikClient({
      host: venue.routerIp || '',
      username: venue.routerUsername || 'admin',
      password: venue.routerPassword || '',
    })

    const result = await client.authorizeUser({
      macAddress: deviceMac || 'auto',
      durationSeconds: duration || 86400,
      userId: session.id,
    })

    // Resolve MAC for bypass
    let bypassMac = deviceMac
    if (!bypassMac || bypassMac === 'auto' || bypassMac === 'unknown') {
      try {
        const foundMac = await client.findMostRecentUnauthenticatedHost()
        if (foundMac) bypassMac = foundMac
      } catch { /* host table might be empty */ }
    }
    if (bypassMac && bypassMac !== 'auto' && bypassMac !== 'unknown') {
      await client.addIpBindingBypass(bypassMac, `session_${session.id.slice(0, 8)}`)
    }

    if (result.success) {
      await updateSessionStatus(session.id, 'active')
    }

    // 6. Log payment
    await db.sql`
      INSERT INTO payments (user_id, session_id, amount, currency, provider, status)
      VALUES (${userId}, ${session.id}, ${priceStr}, 'LSL', 'credit', 'completed')
    `

    return NextResponse.json({
      success: true,
      session,
      newBalance: Number(updated.balance),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Credit Payment]', message)
    return NextResponse.json(
      { success: false, error: 'Payment failed' },
      { status: 500 },
    )
  }
}
