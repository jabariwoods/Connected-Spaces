import { NextRequest, NextResponse } from 'next/server'
import { createSession, updateSessionStatus, getActiveSession } from '@/lib/session-store'
import { createMikroTikClient } from '@/lib/mikrotik'
import { listVenues, getVenueBySlug } from '@/lib/db/venues'
import { getDb } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

export async function POST(request: NextRequest) {
  try {
    const { phone, packageId, duration, deviceMac, name, email, venueSlug } = await request.json()

    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'Phone number is required' },
        { status: 400 },
      )
    }

    // ponytail: update user name/email if provided (register flow)
    if (name || email) {
      const db = getDb()
      const updateData: Record<string, unknown> = {}
      if (name) updateData.name = name
      if (email) updateData.email = email
      await db.orm.update(users).set(updateData as any).where(eq(users.phone, phone))
    }

    // Resolve venue — prefer slug lookup for venue-scoped sessions
    let venue = venueSlug ? await getVenueBySlug(venueSlug) : null
    
    if (!venue) {
      const allVenues = await listVenues()
      venue = allVenues.find(v => v.isActive && v.routerIp?.startsWith('10.0.0.')) ||
              allVenues.find(v => v.isActive) ||
              allVenues[0]
    }

    if (!venue) {
      return NextResponse.json(
        { success: false, error: 'No active venue available' },
        { status: 400 },
      )
    }

    const durationSeconds = duration || 1800

    // ponytail: if user already has an active session, transfer it to this venue
    const existing = await getActiveSession(phone)
    if (existing) {
      const remainingMs = new Date(existing.expiresAt).getTime() - Date.now()
      const remainingSec = Math.max(Math.floor(remainingMs / 1000), 300)
      const client = createMikroTikClient({
        host: venue.routerIp || '',
        username: venue.routerUsername || 'admin',
        password: venue.routerPassword || '',
      })
      await client.authorizeUser({
        macAddress: deviceMac || 'auto',
        durationSeconds: remainingSec,
        userId: existing.id,
      })
      // Update venue on existing session
      await getDb().sql`
        UPDATE sessions SET venue_id = ${venue.id}, updated_at = now()
        WHERE id = ${existing.id}
      `
      existing.venueId = venue.id
      return NextResponse.json({ success: true, session: existing })
    }

    // Create session in DB
    const session = await createSession({
      phone,
      packageId: packageId || 'free_trial',
      venueId: venue.id,
      durationSeconds,
      status: 'pending',
    })

    // Authorize on MikroTik
    const client = createMikroTikClient({
      host: venue.routerIp || '',
      username: venue.routerUsername || 'admin',
      password: venue.routerPassword || '',
    })

    // Create hotspot user account on the router
    const result = await client.authorizeUser({
      macAddress: deviceMac || 'auto',
      durationSeconds,
      userId: session.id,
    })

    // Resolve MAC for bypass — use provided MAC, or look up the most recent unauthenticated host
    let bypassMac = deviceMac
    if (!bypassMac || bypassMac === 'auto' || bypassMac === 'unknown') {
      try {
        const foundMac = await client.findMostRecentUnauthenticatedHost()
        if (foundMac) {
          bypassMac = foundMac
          console.log(`[HOTSPOT] Auto-resolved MAC from host table: ${bypassMac}`)
        }
      } catch (err) {
        console.error('[HOTSPOT] Failed to resolve MAC from host table:', err)
      }
      // ponytail: last resort — match by client IP from Caddy X-Forwarded-For
      if (!bypassMac || bypassMac === 'auto' || bypassMac === 'unknown') {
        try {
          const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || ''
          if (clientIp) {
            console.log(`[HOTSPOT] Trying to resolve MAC by client IP: ${clientIp}`)
            const ipMac = await client.findMacByIp(clientIp)
            if (ipMac) {
              bypassMac = ipMac
              console.log(`[HOTSPOT] Resolved MAC by IP ${clientIp}: ${bypassMac}`)
            } else {
              console.log(`[HOTSPOT] No host found for IP ${clientIp} in host table`)
            }
          } else {
            console.log('[HOTSPOT] No client IP available in headers')
          }
        } catch (err) {
          console.error('[HOTSPOT] Failed to resolve MAC by IP:', err)
        }
      }
    }

    // If we have the client's MAC, add IP binding bypass so they skip hotspot login
    if (bypassMac && bypassMac !== 'auto' && bypassMac !== 'unknown') {
      try {
        await client.addIpBindingBypass(bypassMac, `session_${session.id.slice(0, 8)}`)
        console.log(`[HOTSPOT] Added IP binding bypass for MAC ${bypassMac}`)
        // Record the MAC on the session record
        await getDb().sql`UPDATE sessions SET device_mac = ${bypassMac}, updated_at = now() WHERE id = ${session.id}`
      } catch (err) {
        console.error('[HOTSPOT] Failed to add IP binding bypass:', err)
        // Non-fatal — the user account exists, they may authenticate through the hotspot
      }
    }

    if (result.success) {
      const updated = await updateSessionStatus(session.id, 'active')
      if (updated) Object.assign(session, updated)
      return NextResponse.json({ success: true, session })
    } else {
      return NextResponse.json(
        { success: false, error: 'Failed to authorize on router. Check venue configuration.' },
        { status: 500 },
      )
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('Free session error:', message)
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 },
    )
  }
}