import { NextRequest, NextResponse } from 'next/server'
import { getOtp, deleteOtp } from '@/lib/otp-store'
import { getDb } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { rateLimiter } from '@/lib/rate-limit'

/**
 * Phone-based rate limiter for OTP verification.
 * Limits to 10 verify attempts per phone number per 15 minutes.
 *
 * Keyed by phone (not IP) — uses x-phone header set after body parsing
 * so the sync keyExtractor can read the phone.
 */
const verifyPhoneLimiter = rateLimiter({
  maxRequests: 10,
  windowMs: 15 * 60 * 1000, // 15 minutes
  keyExtractor: (req) => `otp-verify:${req.headers.get('x-phone') || 'unknown'}`,
})

export async function POST(request: NextRequest) {
  try {
    const { phone, otp } = await request.json()

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, error: 'Phone and OTP are required' },
        { status: 400 },
      )
    }

    // Rate limit by phone before checking the OTP
    // Helps prevent brute-force guessing per phone number
    const headers = new Headers(request.headers)
    headers.set('x-phone', phone)
    const rateLimitRequest = new Request(request.url, { headers })

    const result = verifyPhoneLimiter.check(rateLimitRequest)
    if (!result.allowed) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 429, headers: result.headers },
      )
    }

    const stored = await getOtp(phone)

    if (!stored) {
      return NextResponse.json(
        { success: false, error: 'No OTP found. Please request a new one.' },
        { status: 400 },
      )
    }

    if (Date.now() > stored.expires) {
      await deleteOtp(phone)
      return NextResponse.json(
        { success: false, error: 'OTP has expired. Please request a new one.' },
        { status: 400 },
      )
    }

    if (stored.otp !== otp) {
      return NextResponse.json(
        { success: false, error: 'Invalid OTP. Please try again.' },
        { status: 400 },
      )
    }

    // OTP verified — clear OTP fields and mark user as verified
    const db = getDb()
    await deleteOtp(phone)
    await db.orm
      .update(users)
      .set({ isVerified: true })
      .where(eq(users.phone, phone))

    // Look up the actual user row
    const user = await db.orm
      .select({
        id: users.id,
        phone: users.phone,
        name: users.name,
        isVerified: users.isVerified,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1)
      .then((rows) => rows[0] ?? null)

    if (!user) {
      // Shouldn't happen since setOtp creates the row, but guard anyway
      return NextResponse.json(
        { success: false, error: 'User not found after verification' },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Phone verified successfully',
      user,
    })
  } catch (error) {
    console.error('OTP verify error:', error)
    return NextResponse.json(
      { success: false, error: 'Verification failed' },
      { status: 500 },
    )
  }
}
