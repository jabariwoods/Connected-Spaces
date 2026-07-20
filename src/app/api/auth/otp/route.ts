import { NextRequest, NextResponse } from 'next/server'
import { setOtp } from '@/lib/otp-store'
import { rateLimiter } from '@/lib/rate-limit'
import { sendOtpSms } from '@/lib/sms'

/**
 * Phone-based rate limiter for OTP send.
 * Limits to 5 OTP requests per phone number per minute.
 *
 * Uses a custom header (x-phone) set AFTER parsing the request body
 * so the keyExtractor can read the phone synchronously.
 */
const otpPhoneLimiter = rateLimiter({
  maxRequests: 5,
  windowMs: 60_000, // 1 minute
  keyExtractor: (req) => `otp-send:${req.headers.get('x-phone') || 'unknown'}`,
})

export async function POST(request: NextRequest) {
  try {
    const { phone, sms } = await request.json()

    // Validate Lesotho phone format before billing any rate-limit slot
    if (!phone || !phone.startsWith('+266') || phone.length !== 12) {
      return NextResponse.json(
        { success: false, error: 'Invalid Lesotho phone number (+266 + 8 digits)' },
        { status: 400 },
      )
    }

    // Clone the request with phone as a header so the sync keyExtractor can read it
    const headers = new Headers(request.headers)
    headers.set('x-phone', phone)
    const rateLimitRequest = new Request(request.url, { headers })

    const result = otpPhoneLimiter.check(rateLimitRequest)
    if (!result.allowed) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 429, headers: result.headers },
      )
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    // Store OTP with 5-minute expiry (PostgreSQL via Drizzle)
    await setOtp(phone, otp)

    // ponytail: fire-and-forget SMS, skip when caller opts out (e.g. free events)
    if (sms !== false) sendOtpSms(phone, otp).catch(() => {})

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      // ponytail: return OTP for auto-verify flows (free events) and dev
      ...(sms === false || process.env.NODE_ENV !== 'production' ? { otp } : {}),
    })
  } catch (error) {
    console.error('OTP send error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to send OTP' },
      { status: 500 },
    )
  }
}
