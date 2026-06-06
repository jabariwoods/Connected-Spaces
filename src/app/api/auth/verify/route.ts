import { NextRequest, NextResponse } from 'next/server'
import { getOtp, deleteOtp } from '@/lib/otp-store'

export async function POST(request: NextRequest) {
  try {
    const { phone, otp } = await request.json()

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, error: 'Phone and OTP are required' },
        { status: 400 }
      )
    }

    const stored = getOtp(phone)

    if (!stored) {
      return NextResponse.json(
        { success: false, error: 'No OTP found. Please request a new one.' },
        { status: 400 }
      )
    }

    if (Date.now() > stored.expires) {
      deleteOtp(phone)
      return NextResponse.json(
        { success: false, error: 'OTP has expired. Please request a new one.' },
        { status: 400 }
      )
    }

    if (stored.otp !== otp) {
      return NextResponse.json(
        { success: false, error: 'Invalid OTP. Please try again.' },
        { status: 400 }
      )
    }

    // OTP verified — clean up and return user session
    deleteOtp(phone)

    // In production: create/get user from DB
    const user = {
      id: `user_${Math.random().toString(36).slice(2, 10)}`,
      phone,
      createdAt: new Date().toISOString(),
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
      { status: 500 }
    )
  }
}
