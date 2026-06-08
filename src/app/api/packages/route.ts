import { NextRequest, NextResponse } from 'next/server'

const PACKAGES = [
  { id: 'free', name: 'Free Trial', duration: 1800, price: 0, speed: '5 Mbps', popular: false, isFree: true },
]

export async function GET() {
  return NextResponse.json({ success: true, packages: PACKAGES })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { venueId } = body

    if (venueId) {
      return NextResponse.json({
        success: true,
        packages: PACKAGES,
      })
    }

    return NextResponse.json({ success: true, packages: PACKAGES })
  } catch {
    return NextResponse.json(
      { success: false, error: 'Failed to fetch packages' },
      { status: 500 }
    )
  }
}
