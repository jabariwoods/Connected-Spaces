import { NextRequest, NextResponse } from 'next/server'

const PACKAGES = [
  { id: 'free', name: 'Free Trial', duration: 1800, price: 0, speed: '5 Mbps', popular: false, isFree: true },
]

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ venueId: string }> }
) {
  const { venueId } = await params

  // In production: fetch packages for this venue from DB
  console.log(`Fetching packages for venue: ${venueId}`)

  return NextResponse.json({ success: true, venueId, packages: PACKAGES })
}
