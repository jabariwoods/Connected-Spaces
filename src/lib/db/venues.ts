/**
 * Venue database queries (Drizzle ORM)
 *
 * Replaces the former in-memory Map<string, Venue> store with
 * PostgreSQL-backed CRUD operations.
 */
import { eq } from 'drizzle-orm'
import { getDb } from './index'
import { venues } from './schema'
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm'

export type Venue = InferSelectModel<typeof venues>
export type NewVenue = InferInsertModel<typeof venues>
export type VenueUpdate = Partial<Omit<NewVenue, 'id' | 'createdAt'>>

// ── Helpers ────────────────────────────────────────────

/** Basic UUID format check — avoids PG casting errors */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function isValidUuid(s: string): boolean {
  return UUID_RE.test(s)
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'venue'
}

// ── Queries ────────────────────────────────────────────

/** List all venues, newest first */
export async function listVenues(): Promise<Venue[]> {
  const db = getDb()
  return db.orm.select().from(venues).orderBy(venues.createdAt)
}

/** Get a single venue by its UUID */
export async function getVenueById(id: string): Promise<Venue | undefined> {
  if (!isValidUuid(id)) return undefined
  const db = getDb()
  const rows = await db.orm.select().from(venues).where(eq(venues.id, id)).limit(1)
  return rows[0]
}

/** Get a single venue by its slug */
export async function getVenueBySlug(slug: string): Promise<Venue | undefined> {
  const db = getDb()
  const rows = await db.orm.select().from(venues).where(eq(venues.slug, slug)).limit(1)
  return rows[0]
}

/** Create a new venue */
export async function createVenue(data: NewVenue): Promise<Venue> {
  const db = getDb()
  const slug = data.slug || slugify(data.name || 'venue')
  const rows = await db.orm
    .insert(venues)
    .values({ ...data, slug })
    .returning()
  return rows[0]
}

/** Update an existing venue (partial) */
export async function updateVenue(id: string, data: VenueUpdate): Promise<Venue | undefined> {
  const db = getDb()
  const rows = await db.orm
    .update(venues)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(venues.id, id))
    .returning()
  return rows[0]
}

/** Delete a venue */
export async function deleteVenue(id: string): Promise<boolean> {
  const db = getDb()
  const rows = await db.orm
    .delete(venues)
    .where(eq(venues.id, id))
    .returning({ id: venues.id })
  return rows.length > 0
}

/** Upsert a venue by slug (for seeding) */
export async function upsertVenueBySlug(data: NewVenue): Promise<Venue> {
  const existing = await getVenueBySlug(data.slug || slugify(data.name || 'venue'))
  if (existing) {
    const updated = await updateVenue(existing.id, data)
    return updated!
  }
  return createVenue(data)
}
