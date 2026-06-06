import { NextRequest, NextResponse } from 'next/server'

const PACKAGES = [
  { id: 'p1', name: '1 Hour', duration: 3600, price: 5, speed: '10 Mbps', popular: false },
  { id: 'p2', name: 'Daily', duration: 86400, price: 15, speed: '10 Mbps', popular: true },
  { id: 'p3', name: 'Weekly', duration: 604800, price: 50, speed: '20 Mbps', popular: false },
  { id: 'p4', name: 'Monthly', duration: 2592000, price: 100, speed: '20 Mbps', popular: false },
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
