// ponytail: one endpoint, one table. Add refund, void, history when asked.
import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { listVenues, getVenueBySlug } from '@/lib/db/venues'

function generateVoucherCode(): string {
  // 12-digit numeric PIN in groups of 4
  const digits = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10))
  return `${digits.slice(0, 4).join('')} ${digits.slice(4, 8).join('')} ${digits.slice(8, 12).join('')}`
}

export async function POST(request: NextRequest) {
  // API key auth
  const apiKey = request.headers.get('x-api-key')
  if (!apiKey || apiKey !== process.env.KIOSK_API_KEY) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { venueSlug, packageId, amount, phone } = await request.json()

    if (!venueSlug || !packageId || !amount) {
      return NextResponse.json(
        { success: false, error: 'venueSlug, packageId, amount required' },
        { status: 400 },
      )
    }

    const db = getDb()
    const venue = await getVenueBySlug(venueSlug)
    if (!venue) {
      return NextResponse.json({ success: false, error: 'Venue not found' }, { status: 404 })
    }

    // Create voucher
    const voucherCode = generateVoucherCode()
    await db.sql`
      INSERT INTO vouchers (code, value, is_used)
      VALUES (${voucherCode}, ${amount}, false)
    `

    // Record sale
    await db.sql`
      INSERT INTO kiosk_sales (venue_id, package_id, voucher_code, amount, phone)
      VALUES (${venue.id}, ${packageId}, ${voucherCode}, ${amount}, ${phone ?? null})
    `

    // Get package info for receipt
    const [pkg] = await db.sql<Record<string, unknown>[]>`
      SELECT name, duration_hours AS "durationHours"
      FROM packages WHERE id = ${packageId}
      LIMIT 1
    `

    return NextResponse.json({
      success: true,
      voucherCode,
      packageName: pkg?.name ?? 'WiFi Access',
      durationHours: Number(pkg?.durationHours ?? 1),
      venueName: venue.name,
      amount,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[Kiosk Voucher]', message)
    return NextResponse.json({ success: false, error: 'Failed to create voucher' }, { status: 500 })
  }
}
