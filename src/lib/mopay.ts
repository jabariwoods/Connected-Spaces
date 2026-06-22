/**
 * MoPay API Client
 *
 * Integrates with https://mopay.co.ls for mobile money (M-Pesa, EcoCash)
 * and card (Visa/Mastercard) payments.
 *
 * Docs: https://mopay.co.ls/docs
 *
 * Flow:
 *   1. createSession() → get paymentUrl
 *   2. Redirect user to paymentUrl for hosted checkout
 *   3. MoPay redirects back with status params
 *   4. verifySession() to confirm payment state
 */

const MOPAY_API_BASE = 'https://mopay.co.ls/api/external'

export interface MoPayCreateSessionParams {
  amount: string
  reference: string
  redirectUrl: string
  description?: string
  customerEmail?: string
  customerName?: string
  paymentFrequency?: 'ONCE' | 'MONTHLY' | 'ANNUALLY'
  productName?: string
  productDetails?: string
  productImage?: string
  payWhatYouWant?: boolean
  minimumAmount?: string
}

export interface MoPayCreateSessionResponse {
  success: boolean
  sessionId?: string
  paymentUrl?: string
  reference?: string
  amount?: string
  error?: string
}

export interface MoPaySessionDetails {
  id: string
  sessionId: string
  amount: string
  reference: string
  redirectUrl: string
  status: string        // CREATED | COMPLETED | FAILED | CANCELLED | EXPIRED
  selectedPaymentMethod: string | null
  transactionId: string | null
  completedPaymentRef: string | null
  environment: string   // SANDBOX | PRODUCTION
  createdAt: string
  completedAt: string | null
}

export interface MoPayVerifySessionResponse {
  success: boolean
  session?: MoPaySessionDetails
  error?: string
}

/**
 * Get the MoPay API key from environment.
 */
function getApiKey(): string {
  const key = process.env.MOPAY_API_KEY
  if (!key) {
    throw new Error('MOPAY_API_KEY environment variable is not set')
  }
  return key
}

/**
 * Create a payment session on MoPay.
 *
 * Returns a paymentUrl to redirect the user to for hosted checkout.
 */
export async function createPaymentSession(
  params: MoPayCreateSessionParams,
): Promise<MoPayCreateSessionResponse> {
  const apiKey = getApiKey()

  const res = await fetch(`${MOPAY_API_BASE}/payment`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amount,
      reference: params.reference,
      redirectUrl: params.redirectUrl,
      description: params.description,
      customerEmail: params.customerEmail,
      customerName: params.customerName,
      paymentFrequency: params.paymentFrequency ?? 'ONCE',
      productName: params.productName,
      productDetails: params.productDetails,
      productImage: params.productImage,
      payWhatYouWant: params.payWhatYouWant,
      minimumAmount: params.minimumAmount,
    }),
  })

  const data = await res.json()

  if (!res.ok || !data.success) {
    return {
      success: false,
      error: data.error || `MoPay API error: ${res.status}`,
    }
  }

  return {
    success: true,
    sessionId: data.sessionId,
    paymentUrl: data.paymentUrl,
    reference: data.reference,
    amount: data.amount,
  }
}

/**
 * Verify/retrieve a payment session from MoPay.
 *
 * Always verify server-side — do not trust redirect params alone.
 */
export async function verifyPaymentSession(
  sessionId: string,
): Promise<MoPayVerifySessionResponse> {
  const apiKey = getApiKey()

  const res = await fetch(`${MOPAY_API_BASE}/session/v1/${sessionId}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
  })

  const data = await res.json()

  if (!res.ok || !data.success) {
    return {
      success: false,
      error: data.error || `MoPay API error: ${res.status}`,
    }
  }

  return {
    success: true,
    session: data.session,
  }
}

/**
 * Parse the redirect query parameters returned by MoPay after payment.
 *
 * These come as query params on the redirectUrl you provided when creating
 * the session. Always verify the result server-side with verifyPaymentSession().
 */
export interface MoPayRedirectParams {
  status: 'success' | 'failed' | 'cancelled'
  reference: string
  transactionId?: string
  sessionId: string
  amount?: string
  paymentMethod?: 'mpesa' | 'ecocash' | 'card' | 'none'
  error?: string
}

export function parseRedirectParams(
  searchParams: URLSearchParams,
): MoPayRedirectParams {
  return {
    status: (searchParams.get('status') as MoPayRedirectParams['status']) || 'failed',
    reference: searchParams.get('reference') || '',
    transactionId: searchParams.get('transactionId') || undefined,
    sessionId: searchParams.get('sessionId') || '',
    amount: searchParams.get('amount') || undefined,
    paymentMethod: searchParams.get('paymentMethod') as MoPayRedirectParams['paymentMethod'] || undefined,
    error: searchParams.get('error') || undefined,
  }
}
