import { NextRequest, NextResponse } from 'next/server'
import { withRateLimit } from '@/lib/rate-limit'

// Admin credentials from environment variables (dev defaults in .env.example)
const ADMIN_EMAIL = process.env.ADMIN_USERNAME || 'admin'
const ADMIN_PASS = process.env.ADMIN_PASSWORD || 'admin'

async function handleLogin(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password required' },
        { status: 400 },
      )
    }

    // Simple credential check (DEV)
    if (email === ADMIN_EMAIL && password === ADMIN_PASS) {
      // TODO: generate proper JWT for production
      const token = `dev_token_${Math.random().toString(36).slice(2)}`

      return NextResponse.json({
        success: true,
        token,
        user: {
          email: ADMIN_EMAIL,
          name: 'Admin',
          role: 'super_admin',
        },
      })
    }

    return NextResponse.json(
      { success: false, error: 'Invalid email or password' },
      { status: 401 },
    )
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Login failed' },
      { status: 500 },
    )
  }
}

// Rate limit: 3 attempts per 15 minutes per IP
export const POST = withRateLimit(
  { maxRequests: 3, windowMs: 15 * 60 * 1000 },
  handleLogin,
)
