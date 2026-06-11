/**
 * Seed script — populates the venues table with the same initial
 * data that was previously defined in the in-memory store.
 *
 * Usage: npx tsx src/lib/db/seed.ts
 */
import { upsertVenueBySlug } from './venues'

const INITIAL_VENUES = [
  {
    name: 'T Connect Office',
    slug: 't-connect-office',
    location: 'Maseru, Lesotho',
    routerIp: '192.168.88.1',
    routerUsername: 'admin',
    routerPassword: '',
    routerModel: null,
    branding: {},
    isActive: true,
  },
  {
    name: 'Makoanyane Square',
    slug: 'makoanyane-square',
    location: 'Maseru, Lesotho',
    routerIp: '192.168.88.2',
    routerUsername: 'admin',
    routerPassword: '',
    routerModel: null,
    branding: {},
    isActive: true,
  },
  {
    name: 'Cafe Basi',
    slug: 'cafe-basi',
    location: 'Maseru, Lesotho',
    routerIp: '192.168.88.3',
    routerUsername: 'admin',
    routerPassword: '',
    routerModel: null,
    branding: {},
    isActive: true,
  },
  {
    name: 'Pioneer Mall',
    slug: 'pioneer-mall',
    location: 'Maseru West',
    routerIp: '192.168.88.4',
    routerUsername: 'admin',
    routerPassword: '',
    routerModel: null,
    branding: {},
    isActive: true,
  },
  {
    name: 'Library Hub',
    slug: 'library-hub',
    location: 'Maseru, Lesotho',
    routerIp: '192.168.88.5',
    routerUsername: 'admin',
    routerPassword: '',
    routerModel: null,
    branding: {},
    isActive: false,
  },
]

async function seed() {
  console.log('Seeding venues...')
  for (const data of INITIAL_VENUES) {
    const venue = await upsertVenueBySlug(data)
    console.log(`  ✓ ${venue.name} (${venue.id})`)
  }
  console.log('Done.')
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
