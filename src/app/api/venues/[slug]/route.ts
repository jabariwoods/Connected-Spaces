import { NextRequest, NextResponse } from 'next/server'
import { getVenueBySlug } from '@/lib/db/venues'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params
    const venue = await getVenueBySlug(slug)

    if (!venue) {
      return NextResponse.json(
        { success: false, error: 'Venue not found' },
        { status: 404 },
      )
    }

    return NextResponse.json({ success: true, venue })
  } catch (error) {
    console.error('GET /api/venues/[slug] error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch venue' },
      { status: 500 },
    )
  }
}
