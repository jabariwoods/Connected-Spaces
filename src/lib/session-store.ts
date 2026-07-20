/**
 * Session store — Drizzle ORM backed database operations.
 *
 * Replaces the in-memory Map with PostgreSQL. Sessions survive restarts
 * and are queryable by phone, session id, or venue.
 */
import { eq, lte, sql } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { sessions, users, venues, packages } from '@/lib/db/schema'

// ── Types ───────────────────────────────────────────────

export interface SessionRecord {
  id: string
  phone: string
  userId: string
  packageId: string
  packageName: string
  venueId: string
  venueName: string
  deviceMac: string | null
  startedAt: string
  expiresAt: string
  status: string
  isFree: boolean
  amount: number
}

export interface CreateSessionParams {
  phone: string
  packageId: string
  venueId?: string
  deviceMac?: string
  durationSeconds?: number
  status?: string
}

// ── Helpers ─────────────────────────────────────────────

/**
 * Normalise a raw row into a SessionRecord.
 */
function mapRow(row: Record<string, unknown>): SessionRecord {
  return {
    id: String(row.id),
    phone: String(row.phone ?? ''),
    userId: String(row.userId),
    packageId: String(row.packageId),
    packageName: String(row.packageName ?? ''),
    venueId: String(row.venueId ?? ''),
    venueName: String(row.venueName ?? ''),
    deviceMac: row.deviceMac ? String(row.deviceMac) : null,
    startedAt: row.startedAt instanceof Date
      ? row.startedAt.toISOString()
      : String(row.startedAt),
    expiresAt: row.expiresAt instanceof Date
      ? row.expiresAt.toISOString()
      : String(row.expiresAt),
    status: String(row.status),
    isFree: Boolean(row.isFree),
    amount: Number(row.amount),
  }
}

/**
 * Raw query that joins sessions → users → packages → venues.
 * Uses plain SQL to avoid Drizzle query-builder type complexity.
 */
function sessionsWithJoins(db: ReturnType<typeof getDb>) {
  return db.sql<Record<string, unknown>[]>`
    SELECT
      s.id,
      u.phone,
      s.user_id AS "userId",
      s.package_id AS "packageId",
      p.name AS "packageName",
      s.venue_id AS "venueId",
      v.name AS "venueName",
      s.device_mac AS "deviceMac",
      s.started_at AS "startedAt",
      s.expires_at AS "expiresAt",
      s.status,
      CASE WHEN CAST(p.price AS numeric) = 0 THEN true ELSE false END AS "isFree",
      CAST(p.price AS numeric) AS amount
    FROM sessions s
    LEFT JOIN users u ON u.id = s.user_id
    LEFT JOIN packages p ON p.id = s.package_id
    LEFT JOIN venues v ON v.id = s.venue_id
  `
}

// ── Queries ─────────────────────────────────────────────

/**
 * Look up all sessions, optionally filtered by phone or session id.
 */
export async function getSessions(params?: {
  phone?: string
  sessionId?: string
}): Promise<SessionRecord[]> {
  const db = getDb()

  let query = sessionsWithJoins(db)

  if (params?.sessionId) {
    query = db.sql<Record<string, unknown>[]>`${query} WHERE s.id = ${params.sessionId}`
  } else if (params?.phone) {
    query = db.sql<Record<string, unknown>[]>`${query} WHERE u.phone = ${params.phone}`
  }

  query = db.sql<Record<string, unknown>[]>`${query} ORDER BY s.created_at DESC`

  const rows = await query
  return rows.map(mapRow)
}

/**
 * Get a single session by id.
 */
export async function getSessionById(id: string): Promise<SessionRecord | null> {
  const rows = await getSessions({ sessionId: id })
  return rows[0] ?? null
}

/**
 * Get all sessions for a given phone number.
 */
export async function getSessionsByPhone(phone: string): Promise<SessionRecord[]> {
  return getSessions({ phone })
}

/**
 * Get the user's active session (if any). Returns the most recent one.
 */
export async function getActiveSession(phone: string): Promise<SessionRecord | null> {
  const db = getDb()
  // ponytail: direct query, no raw SQL wrapper needed
  const rows = await db.sql<Record<string, unknown>[]>`
    ${sessionsWithJoins(db)}
    WHERE u.phone = ${phone} AND s.status = 'active'
    ORDER BY s.started_at DESC
    LIMIT 1
  `
  return rows[0] ? mapRow(rows[0]) : null
}

/**
 * Look up a package by ID (supports both UUID and string IDs like 'free').
 */
async function resolvePackage(db: ReturnType<typeof getDb>, packageId: string) {
  // Try direct ID lookup
  try {
    const [pkg] = await db.sql<Record<string, unknown>[]>`
      SELECT id, name, CAST(price AS numeric) AS price, venue_id
      FROM packages
      WHERE id = ${packageId}
      LIMIT 1
    `
    if (pkg) return pkg
  } catch {
    // Non-UUID ID (e.g. 'free') — fall through
  }

  // Try name substring match
  const name = packageId.replace(/[_-]/g, ' ')
  const [byName] = await db.sql<Record<string, unknown>[]>`
    SELECT id, name, CAST(price AS numeric) AS price, venue_id
    FROM packages
    WHERE LOWER(name) LIKE LOWER(${'%' + name + '%'})
    LIMIT 1
  `
  if (byName) return byName

  // Grab first active package (cheapest first)
  const [active] = await db.sql<Record<string, unknown>[]>`
    SELECT id, name, CAST(price AS numeric) AS price, venue_id
    FROM packages
    WHERE is_active = true
    ORDER BY price ASC
    LIMIT 1
  `
  if (active) return active

  // Last resort: any package
  const [any] = await db.sql<Record<string, unknown>[]>`
    SELECT id, name, CAST(price AS numeric) AS price, venue_id
    FROM packages
    LIMIT 1
  `
  return any ?? null
}

/**
 * Create a new session.
 *
 * Expects the user, venue, and package to already exist in the database.
 * If the user doesn't exist by phone, creates one.
 */
export async function createSession(params: CreateSessionParams): Promise<SessionRecord> {
  const db = getDb()
  const { phone, packageId, venueId, deviceMac, durationSeconds = 3600, status = 'pending' } = params

  // 1. Upsert user by phone
  const [user] = await db.sql<Record<string, unknown>[]>`
    INSERT INTO users (phone, is_verified)
    VALUES (${phone}, true)
    ON CONFLICT (phone) DO UPDATE SET updated_at = now()
    RETURNING id, phone
  `

  if (!user) throw new Error('Failed to create/find user')

  // 2. Look up the package
  const pkg = await resolvePackage(db, packageId)
  if (!pkg) throw new Error('No package found. Seed packages first.')

  // 3. Resolve venue
  const [venue] = venueId
    ? await db.sql<Record<string, unknown>[]>`
        SELECT id, name FROM venues WHERE id = ${venueId} LIMIT 1
      `
    : await db.sql<Record<string, unknown>[]>`
        SELECT id, name FROM venues WHERE is_active = true LIMIT 1
      `

  // 4. Resolve IDs
  const userId = String(user.id)
  const pkgId = String(pkg.id)
  const pkgVenueId = pkg.venue_id ? String(pkg.venue_id) : null
  const venueId2 = venue?.id ? String(venue.id) : pkgVenueId

  // 5. Calculate expiry
  const expiresAt = new Date(Date.now() + durationSeconds * 1000).toISOString()

  // 6. Insert session
  const [session] = await db.sql<Record<string, unknown>[]>`
    INSERT INTO sessions (user_id, venue_id, package_id, device_mac, started_at, expires_at, status)
    VALUES (${userId}, ${venueId2}, ${pkgId}, ${deviceMac ?? null}, now(), ${expiresAt}, ${status})
    RETURNING id, user_id AS "userId", venue_id AS "venueId", package_id AS "packageId",
      device_mac AS "deviceMac", started_at AS "startedAt", expires_at AS "expiresAt", status
  `

  return mapRow({
    ...session,
    phone: user.phone,
    packageName: pkg.name,
    venueName: venue?.name ?? '',
    isFree: Number(pkg.price) === 0,
    amount: Number(pkg.price),
  })
}

/**
 * Update session status.
 */
export async function updateSessionStatus(
  id: string,
  status: 'active' | 'expired' | 'revoked',
): Promise<SessionRecord | null> {
  const db = getDb()

  await db.sql`
    UPDATE sessions SET status = ${status}
    WHERE id = ${id}
  `

  return getSessionById(id)
}

/**
 * Invalidate all expired sessions (set status → 'expired').
 * Returns count of rows updated.
 */
export async function expireStaleSessions(): Promise<number> {
  const db = getDb()
  const result = await db.sql`
    UPDATE sessions SET status = 'expired'
    WHERE status = 'active' AND expires_at <= now()
  `
  return result.count ?? 0
}
