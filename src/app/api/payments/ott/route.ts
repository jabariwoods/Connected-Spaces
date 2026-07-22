import { NextRequest, NextResponse } from 'next/server'
import { checkVoucher, remitVoucher } from '@/lib/ott'
import { createSession, getActiveSession } from '@/lib/session-store'
import { createMikroTikClient } from '@/lib/mikrotik'
import { getDb } from '@/lib/db'
import { listVenues } from '@/lib/db/venues'

/**
 * POST /api/payments/ott
 *
 * One-shot OTT voucher payment: validate PIN → redeem → create session.
 *
 * Body: { pin, packageId, price, duration, phone, deviceMac? }
 */
export async function POST(request: NextRequest) {
  try {
    const { pin, packageId, price, duration, phone, deviceMac } =
      await request.json()

    if (!pin || !packageId || !price || !duration || !phone) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: pin, packageId, price, duration, phone' },
        { status: 400 },
      )
    }

    // ponytail: check local vouchers first — skip OTT API for T-Connect vouchers
    const [localVoucher] = await getDb().sql<Record<string, unknown>[]>`
      UPDATE vouchers SET is_used = true, used_at = now()
      WHERE code = ${pin} AND is_used = false
      RETURNING value, code
    `
    if (localVoucher) {
      const value = String(localVoucher.value)
      const venues = await listVenues()
      const venue =
        venues.find((v) => v.isActive && v.routerIp?.startsWith('10.0.0.')) ||
        venues.find((v) => v.isActive) ||
        venues[0]

      const session = await createSession({ phone, packageId, venueId: venue?.id, durationSeconds: parseInt(duration, 10) || 3600, status: 'pending' })

      if (venue?.routerIp && venue.routerUsername) {
        try {
          const client = createMikroTikClient({ host: venue.routerIp, username: venue.routerUsername, password: venue.routerPassword || '' })
          const authResult = await client.authorizeUser({ macAddress: deviceMac || 'auto', durationSeconds: parseInt(duration, 10) || 3600, userId: session.id })
          // Resolve MAC for bypass
          let bypassMac = deviceMac
          if (!bypassMac || bypassMac === 'auto' || bypassMac === 'unknown') {
            try { const m = await client.findMostRecentUnauthenticatedHost(); if (m) bypassMac = m } catch {}
          }
          if (bypassMac && bypassMac !== 'auto' && bypassMac !== 'unknown') {
            await client.addIpBindingBypass(bypassMac, `session_${session.id.slice(0, 8)}`)
          }
          if (authResult.success) {
            const { updateSessionStatus } = await import('@/lib/session-store')
            await updateSessionStatus(session.id, 'active')
          }
        } catch (err) { console.error('[Local Voucher] Auth failed:', err) }
      }
      return NextResponse.json({ success: true, session, voucherAmount: value, voucherBalance: '0.00' })
    }

    // ponytail: if user already has a paid session, transfer it — don't charge again
    const existing = await getActiveSession(phone)
    if (existing) {
      const remainingMs = new Date(existing.expiresAt).getTime() - Date.now()
      const remainingSec = Math.max(Math.floor(remainingMs / 1000), 300)
      const venues = await listVenues()
      const venue =
        venues.find((v) => v.isActive && v.routerIp?.startsWith('10.0.0.')) ||
        venues.find((v) => v.isActive) ||
        venues[0]
      if (venue?.routerIp && venue.routerUsername) {
        try {
          const client = createMikroTikClient({
            host: venue.routerIp,
            username: venue.routerUsername,
            password: venue.routerPassword || '',
          })
          await client.authorizeUser({
            macAddress: deviceMac || 'auto',
            durationSeconds: remainingSec,
            userId: existing.id,
          })
          const { getDb } = await import('@/lib/db')
          await getDb().sql`
            UPDATE sessions SET venue_id = ${venue.id}, updated_at = now()
            WHERE id = ${existing.id}
          `
          existing.venueId = venue.id
        } catch (err) {
          console.error('[OTT] Transfer authorization failed:', err)
        }
      }
      return NextResponse.json({
        success: true,
        session: existing,
        transferred: true,
        message: 'Active session transferred to this venue',
      })
    }

    // 1. Validate voucher
    const check = await checkVoucher(pin)

    if (!check.success) {
      return NextResponse.json(
        { success: false, error: check.message || 'Invalid voucher PIN' },
        { status: 400 },
      )
    }

    const voucherValue = parseFloat(check.value || '0')
    const priceNum = parseFloat(price)

    if (voucherValue < priceNum) {
      return NextResponse.json(
        {
          success: false,
          error: `Insufficient voucher value. Voucher: R${voucherValue}, Price: R${price}`,
        },
        { status: 400 },
      )
    }

    // 2. Redeem exact amount
    const phoneClean = phone.replace(/[^a-zA-Z0-9]/g, '').slice(-10)
    const uniqueRef = `CS_${packageId.slice(0, 8)}_${phoneClean}_${Date.now()}`

    const remit = await remitVoucher({
      pin,
      amount: price,
      mobile: phone,
      uniqueReference: uniqueRef,
    })

    if (!remit.success) {
      return NextResponse.json(
        {
          success: false,
          error: remit.message || 'Voucher redemption failed',
          errorCode: remit.errorCode,
        },
        { status: 400 },
      )
    }

    // 3. Find active venue
    const venues = await listVenues()
    const venue =
      venues.find((v) => v.isActive && v.routerIp?.startsWith('10.0.0.')) ||
      venues.find((v) => v.isActive) ||
      venues[0]

    // 4. Create DB session
    const session = await createSession({
      phone,
      packageId,
      venueId: venue?.id,
      deviceMac,
      durationSeconds: parseInt(duration, 10) || 3600,
      status: 'pending',
    })

    // 5. Authorize on MikroTik (fire and forget — session is created either way)
    if (venue?.routerIp && venue.routerUsername) {
      try {
        const client = createMikroTikClient({
          host: venue.routerIp,
          username: venue.routerUsername,
          password: venue.routerPassword || '',
        })

        const result = await client.authorizeUser({
          macAddress: deviceMac || 'auto',
          durationSeconds: parseInt(duration, 10) || 3600,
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
          const { updateSessionStatus } = await import('@/lib/session-store')
          await updateSessionStatus(session.id, 'active')
        }
      } catch (err) {
        // Log but don't fail — session exists in DB, user can retry
        const message = err instanceof Error ? err.message : String(err)
        console.error('[OTT] MikroTik authorization failed:', message)
      }
    }

    return NextResponse.json({
      success: true,
      session,
      voucherAmount: remit.voucherAmount,
      voucherBalance: remit.voucherBalance,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[OTT Payment]', message)
    return NextResponse.json(
      { success: false, error: 'Payment processing failed' },
      { status: 500 },
    )
  }
}
