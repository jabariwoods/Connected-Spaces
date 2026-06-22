/**
 * Seed paid packages for both venues.
 *
 * Run: npx tsx src/lib/db/seed-packages.ts
 */

import { getDb } from './index'
import { packages } from './schema'
import { listVenues } from './venues'

const PAID_PACKAGES = [
  { name: '1 Hour', durationHours: 1, price: '2.00', speedLimit: '5 Mbps' },
  { name: '3 Hours', durationHours: 3, price: '5.00', speedLimit: '10 Mbps' },
  { name: '1 Day', durationHours: 24, price: '12.00', speedLimit: '15 Mbps' },
  { name: '1 Week', durationHours: 168, price: '50.00', speedLimit: '20 Mbps' },
  { name: '1 Month', durationHours: 720, price: '150.00', speedLimit: '25 Mbps' },
]

async function main() {
  const db = getDb()
  const venues = await listVenues()

  if (venues.length === 0) {
    console.error('No venues found. Seed venues first.')
    process.exit(1)
  }

  for (const venue of venues) {
    console.log(`\nSeeding packages for venue: ${venue.name} (${venue.id})`)

    for (const pkg of PAID_PACKAGES) {
      // Check if a package with this name already exists for this venue
      const existing = await db.sql`
        SELECT id FROM packages
        WHERE venue_id = ${venue.id} AND name = ${pkg.name}
        LIMIT 1
      `

      if (existing.length > 0) {
        console.log(`  ⏩ ${pkg.name} — already exists`)
        continue
      }

      await db.sql`
        INSERT INTO packages (venue_id, name, duration_hours, price, speed_limit, is_active)
        VALUES (${venue.id}, ${pkg.name}, ${pkg.durationHours}, ${pkg.price}, ${pkg.speedLimit}, true)
      `

      console.log(`  ✅ ${pkg.name} — R${pkg.price} (${pkg.speedLimit})`)
    }
  }

  console.log('\n✅ Done seeding paid packages')
  process.exit(0)
}

main().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
