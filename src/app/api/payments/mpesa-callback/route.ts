import { NextRequest, NextResponse } from 'next/server'

// M-Pesa callback endpoint — called by Safaricom after payment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('[M-Pesa Callback]', JSON.stringify(body, null, 2))

    // Extract callback data
    const {
      Body: {
        stkCallback: {
          ResultCode,
          ResultDesc,
          MerchantRequestID,
          CheckoutRequestID,
          CallbackMetadata,
        } = {},
      } = {},
    } = body

    if (ResultCode === 0) {
      // Payment successful — extract transaction details
      const items = CallbackMetadata?.Item || []
      const getItem = (name: string) =>
        items.find((i: any) => i.Name === name)?.Value

      const transaction = {
        mpesaReceipt: getItem('MpesaReceiptNumber'),
        transactionDate: getItem('TransactionDate'),
        phone: getItem('PhoneNumber'),
        amount: getItem('Amount'),
      }

      console.log('[M-Pesa] Payment successful:', transaction)

      // In production: update session status in DB + authorize on MikroTik
      return NextResponse.json({
        success: true,
        message: 'Payment confirmed',
        transaction,
      })
    } else {
      // Payment failed
      console.log('[M-Pesa] Payment failed:', ResultDesc)
      return NextResponse.json({
        success: false,
        error: ResultDesc || 'Payment failed',
        resultCode: ResultCode,
      })
    }
  } catch (error) {
    console.error('[M-Pesa] Callback error:', error)
    return NextResponse.json(
      { success: false, error: 'Callback processing failed' },
      { status: 500 }
    )
  }
}
