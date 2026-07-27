/**
 * OTT Voucher API Client
 *
 * Docs: OTT Redemption Specification v6.1
 * Base: https://test-api.ott{country}.com → prod drops "test-" prefix
 *
 * Auth: Basic Auth header + SHA-256 hash of (APIKey + sorted param values)
 * Encoding: application/x-www-form-urlencoded (POST)
 *
 * ponytail: crypto.createHash is stdlib. SHA-256, no deps.
 */
import { createHash } from 'crypto'

const OTT_BASE_URL =
  process.env.OTT_BASE_URL || 'https://test-api.ott.co.ls'
const OTT_USERNAME = process.env.OTT_USERNAME || ''
const OTT_PASSWORD = process.env.OTT_PASSWORD || ''
const OTT_API_KEY = process.env.OTT_API_KEY || ''
const OTT_VENDOR_ID = parseInt(process.env.OTT_VENDOR_ID || '1', 10)

// ── Safe response parser ───────────────────────────

/** ponytail: OTT returns plain text on 401/404, JSON on 200.
 *  One try/catch here instead of three in the callers. */
async function parseOttResponse(res: Response): Promise<Record<string, string>> {
  try {
    return await res.json()
  } catch {
    const text = await res.text().catch(() => '')
    return { success: 'false', message: text || 'Empty response', errorCode: String(res.status) }
  }
}

// ── Hash helper ──────────────────────────────────────────

/**
 * OTT requires SHA-256 of: APIKey + param values (alphabetical by key).
 * Values only, no param names, no separators.
 *
 * Example:
 *   APIKey: abc-123
 *   amount: 5, pin: 123456 → "abc-1235123456" → SHA-256
 */
function ottHash(apiKey: string, params: Record<string, string>): string {
  const sortedKeys = Object.keys(params).sort()
  const data = apiKey + sortedKeys.map((k) => params[k]).join('')
  return createHash('sha256').update(data).digest('hex')
}

function basicAuth(): string {
  const token = Buffer.from(`${OTT_USERNAME}:${OTT_PASSWORD}`).toString('base64')
  return `Basic ${token}`
}

// ── Types ────────────────────────────────────────────────

export interface CheckVoucherResponse {
  success: boolean
  message?: string
  serial?: string
  value?: string
}

export interface RemitVoucherParams {
  pin: string
  amount: string
  account?: string
  clientID?: string
  mobile?: string
  uniqueReference: string
}

export interface RemitVoucherResponse {
  success: boolean
  voucherID?: string
  voucherAmount?: string
  voucherBalance?: string
  errorCode?: string
  message?: string
}

// ── API calls ────────────────────────────────────────────

/**
 * Validate a voucher PIN and get its value.
 */
export async function checkVoucher(
  voucherPin: string,
): Promise<CheckVoucherResponse> {
  const hashParams: Record<string, string> = {
    vendorID: String(OTT_VENDOR_ID),
    voucherPIN: voucherPin,
  }
  const hash = ottHash(OTT_API_KEY, hashParams)

  const body = new URLSearchParams({
    vendorID: String(OTT_VENDOR_ID),
    voucherPIN: voucherPin,
    hash,
  })

  const res = await fetch(`${OTT_BASE_URL}/api/v1/CheckVoucher`, {
    method: 'POST',
    headers: {
      Authorization: basicAuth(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })

  const data = await parseOttResponse(res)

  // ponytail: OTT returns 200 or 201 for valid responses
  if ((res.status === 200 || res.status === 201) && data.success === 'true') {
    return {
      success: true,
      message: data.message,
      serial: data.serial,
      value: data.value,
    }
  }

  return {
    success: false,
    message: data.message || 'Invalid voucher',
  }
}

/**
 * Redeem a voucher for a specified amount.
 *
 * Unique reference is critical — use it with CheckRemitVoucher
 * to recover from timeouts. Never retry RemitVoucher blindly.
 */
export async function remitVoucher(
  params: RemitVoucherParams,
): Promise<RemitVoucherResponse> {
  const hashParams: Record<string, string> = {
    account: params.account || '',
    amount: params.amount,
    clientID: params.clientID || '',
    mobile: params.mobile || '',
    pin: params.pin,
    uniqueReference: params.uniqueReference,
    vendorID: String(OTT_VENDOR_ID),
  }
  const hash = ottHash(OTT_API_KEY, hashParams)

  const body = new URLSearchParams({
    account: params.account || '',
    amount: params.amount,
    clientID: params.clientID || '',
    mobile: params.mobile || '',
    pin: params.pin,
    uniqueReference: params.uniqueReference,
    vendorID: String(OTT_VENDOR_ID),
    hash,
  })

  const res = await fetch(`${OTT_BASE_URL}/api/v1/RemitVoucher`, {
    method: 'POST',
    headers: {
      Authorization: basicAuth(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })

  const data = await parseOttResponse(res)

  if ((res.status === 200 || res.status === 201) && data.success === 'true') {
    return {
      success: true,
      voucherID: data.voucherID,
      voucherAmount: data.voucherAmount,
      voucherBalance: data.voucherBalance,
    }
  }

  return {
    success: false,
    errorCode: data.errorCode,
    message: data.message || 'Redemption failed',
  }
}

/**
 * Check if a previous RemitVoucher call succeeded.
 * Use this instead of retrying RemitVoucher on timeout.
 */
export async function checkRemitVoucher(
  uniqueReference: string,
): Promise<RemitVoucherResponse> {
  const hash = ottHash(OTT_API_KEY, { uniqueReference })

  const body = new URLSearchParams({ uniqueReference, hash })

  const res = await fetch(`${OTT_BASE_URL}/api/v1/CheckRemitVoucher`, {
    method: 'POST',
    headers: {
      Authorization: basicAuth(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  })

  const data = await parseOttResponse(res)

  if ((res.status === 200 || res.status === 201) && data.success === 'true') {
    return {
      success: true,
      voucherAmount: data.voucherAmount,
      voucherBalance: data.voucherBalance,
    }
  }

  return {
    success: false,
    errorCode: data.errorCode,
    message: data.message || 'Reference not found',
  }
}
