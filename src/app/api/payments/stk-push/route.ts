import { NextRequest, NextResponse } from 'next/server'
import { stkPush } from '@/lib/mpesa'

export async function POST(request: NextRequest) {
  try {
    const { phone, packageId, amount } = await request.json()

    if (!phone || !amount) {
      return NextResponse.json(
        { success: false, error: 'Phone and amount are required' },
        { status: 400 }
      )
    }

    // Call M-Pesa STK push (mock in dev)
    const result = await stkPush({
      phoneNumber: phone,
      amount,
      accountRef: packageId || 'default',
      transactionDesc: 'T Connect WiFi Package',
    })

    return NextResponse.json({
      success: result.success,
      checkoutRequestId: result.checkoutRequestId || `mock-${Date.now()}`,
      message: result.success ? 'STK push sent to your phone' : (result.error || 'Payment failed'),
    })
  } catch {
    console.error('STK push error:')

    // In dev mode, return mock success
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.json({
        success: true,
        checkoutRequestId: `mock-${Date.now()}`,
        message: 'DEV MODE: Payment mock successful',
      })
    }

    return NextResponse.json(
      { success: false, error: 'Payment failed' },
      { status: 500 }
    )
  }
}
