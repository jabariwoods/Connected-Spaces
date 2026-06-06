import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  // In production: fetch venue detail from DB
  const venue = {
    id: slug,
    name: 'Sample Venue',
    location: 'Maseru',
    status: 'active',
  }

  return NextResponse.json({ success: true, venue })
}
