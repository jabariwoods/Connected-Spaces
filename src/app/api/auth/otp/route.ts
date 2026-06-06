import { NextRequest, NextResponse } from 'next/server'
import { setOtp } from '@/lib/otp-store'

export async function POST(request: NextRequest) {
  try {
    const { phone } = await request.json()

    // Validate Lesotho phone format
    if (!phone || !phone.startsWith('+266') || phone.length !== 12) {
      return NextResponse.json(
        { success: false, error: 'Invalid Lesotho phone number (+266 + 8 digits)' },
        { status: 400 }
      )
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    // Store OTP with 5-minute expiry (shared store)
    setOtp(phone, otp)

    console.log(`[DEV] OTP for ${phone}: ${otp}`)

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      // DEV: return OTP for testing (remove in production)
      otp,
    })
  } catch (error) {
    console.error('OTP send error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to send OTP' },
      { status: 500 }
    )
  }
}
