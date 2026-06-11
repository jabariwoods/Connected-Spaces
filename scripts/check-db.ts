import { getDb } from '../src/lib/db/index'

async function check() {
  const db = getDb()
  const venues = await db.sql`SELECT id, name FROM venues`
  console.log('Venues:', venues.length)
  const packages = await db.sql`SELECT id, name, venue_id FROM packages`
  console.log('Packages:', packages.length)
  
  if (packages.length === 0 && venues.length > 0) {
    console.log('Seeding packages...')
    for (const venue of venues) {
      await db.sql`
        INSERT INTO packages (venue_id, name, duration_hours, price, speed_limit, is_active)
        VALUES (${venue.id}, 'Free Trial', 0.5, 0, '5 Mbps', true)
      `
    }
    console.log('Seeded Free Trial package for each venue')
  }
  
  process.exit(0)
}

check().catch(err => {
  console.error(err)
  process.exit(1)
})
