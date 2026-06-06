import { NextRequest, NextResponse } from 'next/server'

const PACKAGES = [
  { id: 'p1', name: '1 Hour', duration: 3600, price: 5, speed: '10 Mbps', popular: false, isFree: false },
  { id: 'p2', name: 'Daily', duration: 86400, price: 15, speed: '10 Mbps', popular: true, isFree: false },
  { id: 'p3', name: 'Weekly', duration: 604800, price: 50, speed: '20 Mbps', popular: false, isFree: false },
  { id: 'p4', name: 'Monthly', duration: 2592000, price: 100, speed: '20 Mbps', popular: false, isFree: false },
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
