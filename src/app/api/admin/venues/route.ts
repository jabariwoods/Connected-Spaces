import { NextRequest, NextResponse } from 'next/server'
import { listVenues, getVenueById, createVenue } from '@/lib/db/venues'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (id) {
      const venue = await getVenueById(id)
      if (!venue) {
        return NextResponse.json(
          { success: false, error: 'Venue not found' },
          { status: 404 },
        )
      }
      return NextResponse.json({ success: true, venue })
    }

    const all = await listVenues()
    return NextResponse.json({ success: true, venues: all })
  } catch (error) {
    console.error('GET /api/admin/venues error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch venues' },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const venue = await createVenue({
      name: body.name || 'New Venue',
      location: body.location || '',
      routerIp: body.routerIp || '',
      routerUsername: body.routerUsername || 'admin',
      routerPassword: body.routerPassword || '',
      routerModel: body.routerModel || null,
      branding: body.branding || {},
      isActive: true,
      slug: body.slug || null,
    })

    return NextResponse.json(
      { success: true, venue, message: 'Venue onboarded successfully' },
      { status: 201 },
    )
  } catch (error) {
    console.error('POST /api/admin/venues error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create venue' },
      { status: 500 },
    )
  }
}
