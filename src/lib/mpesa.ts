/**
 * M-Pesa Daraja API Client
 *
 * Handles STK Push (Lipa Na M-Pesa Online) for mobile money payments.
 * Sandbox: https://developer.safaricom.co.za/
 *
 * In development, logs transactions to console instead of calling the real API.
 */

export interface StkPushRequest {
  phoneNumber: string    // e.g. "254712345678"
  amount: number
  accountRef: string     // e.g. "session-<uuid>"
  transactionDesc: string
}

export interface StkPushResponse {
  success: boolean
  merchantRequestId?: string
  checkoutRequestId?: string
  responseDescription?: string
  error?: string
}

export interface PaymentCallback {
  merchantRequestId: string
  checkoutRequestId: string
  resultCode: number       // 0 = success
  resultDesc: string
  amount: number
  mpesaReceiptNumber: string
  transactionDate: string
  phoneNumber: string
}

// ── M-Pesa API helpers ─────────────────────────────────

async function getAccessToken(): Promise<string> {
  const consumerKey = process.env.MPESA_CONSUMER_KEY!
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET!
  const auth = btoa(`${consumerKey}:${consumerSecret}`)

  const env = process.env.MPESA_ENVIRONMENT === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke'

  const res = await fetch(`${env}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  })

  const data = await res.json()
  return data.access_token
}

function timestamp(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  return `${year}${month}${day}${hours}${minutes}${seconds}`
}

function password(shortcode: string, passkey: string, ts: string): string {
  return btoa(`${shortcode}${passkey}${ts}`)
}

// ── STK Push ───────────────────────────────────────────

export async function stkPush(request: StkPushRequest): Promise<StkPushResponse> {
  // In dev, log and return mock success
  if (process.env.MPESA_ENVIRONMENT === 'sandbox' || !process.env.MPESA_CONSUMER_KEY) {
    console.log('[MPESA MOCK] STK Push:', request)
    return {
      success: true,
      merchantRequestId: `mock-${Date.now()}`,
      checkoutRequestId: `mock-checkout-${Date.now()}`,
      responseDescription: 'Success (mock)',
    }
  }

  try {
    const token = await getAccessToken()
    const shortcode = process.env.MPESA_SHORTCODE!
    const passkey = process.env.MPESA_PASSKEY!
    const ts = timestamp()
    const env = process.env.MPESA_ENVIRONMENT === 'production'
      ? 'https://api.safaricom.co.ke'
      : 'https://sandbox.safaricom.co.ke'

    const res = await fetch(`${env}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password(shortcode, passkey, ts),
        Timestamp: ts,
        TransactionType: 'CustomerPayBillOnline',
        Amount: request.amount,
        PartyA: request.phoneNumber,
        PartyB: shortcode,
        PhoneNumber: request.phoneNumber,
        CallBackURL: `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/mpesa-callback`,
        AccountReference: request.accountRef,
        TransactionDesc: request.transactionDesc,
      }),
    })

    const data = await res.json()
    return {
      success: data.ResponseCode === '0',
      merchantRequestId: data.MerchantRequestID,
      checkoutRequestId: data.CheckoutRequestID,
      responseDescription: data.ResponseDescription,
    }
  } catch (error) {
    console.error('[MPESA] STK Push error:', error)
    return { success: false, error: String(error) }
  }
}
