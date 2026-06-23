import { NextRequest, NextResponse } from 'next/server'
import { verifyPaymentSession } from '@/lib/mopay'
import { createSession, updateSessionStatus } from '@/lib/session-store'
import { createMikroTikClient } from '@/lib/mikrotik'
import { listVenues } from '@/lib/db/venues'

/**
 * GET /api/payments/mopay/callback
 *
 * Handles the redirect back from MoPay after payment.
 *
 * MoPay sends query params: status, reference, transactionId, sessionId,
 * amount, paymentMethod, error.
 *
 * We verify the session server-side, then activate the user on the router.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const reference = searchParams.get('reference')
    const transactionId = searchParams.get('transactionId')
    const sessionId = searchParams.get('sessionId')
    const amount = searchParams.get('amount')
    const paymentMethod = searchParams.get('paymentMethod')
    const errorMsg = searchParams.get('error')

    // Build the redirect URL for the success/failure page
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    // If payment was cancelled or failed, redirect to the payment page
    if (status === 'cancelled' || status === 'failed') {
      return NextResponse.redirect(
        new URL(`/payment?status=${status}&error=${encodeURIComponent(errorMsg || 'Payment ' + status)}`, baseUrl),
      )
    }

    // If success, verify server-side
    if (status === 'success' && sessionId) {
      // 1. Verify with MoPay API (don't trust redirect params alone)
      const verification = await verifyPaymentSession(sessionId)

      if (!verification.success || !verification.session) {
        console.error('[MoPay Callback] Verification failed:', verification.error)
        return NextResponse.redirect(
          new URL(`/payment?status=failed&error=${encodeURIComponent('Payment verification failed')}`, baseUrl),
        )
      }

      const moPaySession = verification.session

      // Confirm payment is actually completed
      if (moPaySession.status !== 'COMPLETED' || !moPaySession.transactionId) {
        console.error('[MoPay Callback] Payment not completed:', moPaySession.status, 'txn:', moPaySession.transactionId)
        return NextResponse.redirect(
          new URL(`/payment?status=failed&error=${encodeURIComponent('Payment not completed')}`, baseUrl),
        )
      }

      // 2. Create the WiFi session in DB and activate on MikroTik
      // Phone is embedded in the reference: "CS_{packageId}_{phone}_{timestamp}"
      const refParts = (reference || '').split('_')
      const internalPackageId = refParts.length >= 2 ? refParts[1] : 'free'
      const customerPhone = refParts.length >= 3 ? refParts[2] : ''

      // Find active venue
      const allVenues = await listVenues()
      const venue = allVenues.find((v) => v.isActive && v.routerIp?.startsWith('10.0.0.')) ||
                    allVenues.find((v) => v.isActive) ||
                    allVenues[0]

      if (!venue) {
        console.error('[MoPay Callback] No active venue found')
        return NextResponse.redirect(
          new URL(`/success?status=warning&sessionId=${sessionId}&amount=${amount}&paymentMethod=${paymentMethod || ''}`, baseUrl),
        )
      }

      // Create session (duration based on payment amount or default to 1 day)
      const durationSeconds = 86400 // 1 day default for paid sessions

      const dbSession = await createSession({
        phone: customerPhone || `mopay_${reference || sessionId}`,
        packageId: internalPackageId,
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

      const result = await client.authorizeUser({
        macAddress: 'auto',
        durationSeconds,
        userId: dbSession.id,
      })

      if (result.success) {
        await updateSessionStatus(dbSession.id, 'active')
      }

      // 3. Redirect to success page
      const successUrl = new URL('/success', baseUrl)
      successUrl.searchParams.set('sessionId', dbSession.id)
      successUrl.searchParams.set('duration', String(durationSeconds))
      successUrl.searchParams.set('amount', amount || '0')
      successUrl.searchParams.set('paymentMethod', paymentMethod || '')
      successUrl.searchParams.set('transactionId', transactionId || '')
      successUrl.searchParams.set('isFree', 'false')

      return NextResponse.redirect(successUrl)
    }

    // Unknown status — redirect to packages
    return NextResponse.redirect(new URL('/packages', baseUrl))
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[MoPay Callback] Error:', message)

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    return NextResponse.redirect(
      new URL(`/payment?status=error&error=${encodeURIComponent(message)}`, baseUrl),
    )
  }
}
