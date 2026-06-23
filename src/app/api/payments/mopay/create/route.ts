import { NextRequest, NextResponse } from 'next/server'
import { createPaymentSession } from '@/lib/mopay'

/**
 * POST /api/payments/mopay/create
 *
 * Creates a MoPay payment session and returns the paymentUrl
 * to redirect the user to for hosted checkout.
 */
export async function POST(request: NextRequest) {
  try {
    const { amount, reference, redirectUrl, description, customerEmail, customerName } = await request.json()

    if (!amount || !reference || !redirectUrl) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: amount, reference, redirectUrl' },
        { status: 400 },
      )
    }

    // Build the redirect URL — MoPay will send the user back here
    // after payment. Include our internal reference so we can match it.
    const result = await createPaymentSession({
      amount: String(amount),
      reference,
      redirectUrl,
      description: description || 'T Connect WiFi Access',
      customerEmail,
      customerName,
    })

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || 'Failed to create MoPay session' },
        { status: 502 },
      )
    }

    return NextResponse.json({
      success: true,
      sessionId: result.sessionId,
      paymentUrl: result.paymentUrl,
      reference: result.reference,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[MoPay Create] Error:', message)
    return NextResponse.json(
      { success: false, error: 'Payment service unavailable' },
      { status: 500 },
    )
  }
}
