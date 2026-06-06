import { NextRequest, NextResponse } from 'next/server'

// Admin credentials (DEV only — use DB + hashed passwords in production)
const ADMIN_CREDENTIALS = {
  email: 'admin@tconnect.co.ls',
  password: 'admin123', // Change in production!
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password required' },
        { status: 400 }
      )
    }

    // Simple credential check (DEV)
    if (email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
      // In production: generate JWT token
      const token = `dev_token_${Math.random().toString(36).slice(2)}`

      return NextResponse.json({
        success: true,
        token,
        user: {
          email: ADMIN_CREDENTIALS.email,
          name: 'Admin',
          role: 'super_admin',
        },
      })
    }

    return NextResponse.json(
      { success: false, error: 'Invalid email or password' },
      { status: 401 }
    )
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Login failed' },
      { status: 500 }
    )
  }
}
