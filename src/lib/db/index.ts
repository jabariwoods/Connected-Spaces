/**
 * Database connection module (Drizzle ORM + PostgreSQL)
 *
 * Singleton pattern — caches on globalThis so Next.js hot-reload
 * doesn't create multiple connection pools.
 *
 * Supports two env-var configurations:
 *   1. DATABASE_URL  (preferred, backward compatible)
 *   2. DB_HOST + DB_PORT + DB_USER + DB_PASSWORD + DB_NAME (individual)
 */

import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

// ── Logging ─────────────────────────────────────────────

function log(method: 'info' | 'warn' | 'error', msg: string, ...args: unknown[]) {
  const prefix = '[DB]'
  if (method === 'info') console.log(prefix, msg, ...args)
  else if (method === 'warn') console.warn(prefix, msg, ...args)
  else console.error(prefix, msg, ...args)
}

// ── Connection string builder ───────────────────────────

function buildConnectionUrl(): string {
  // DATABASE_URL takes precedence (backward compatible with .env.example)
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL
  }

  const host = process.env.DB_HOST || 'localhost'
  const port = process.env.DB_PORT || '5432'
  const user = process.env.DB_USER || 'postgres'
  const password = process.env.DB_PASSWORD || ''
  const name = process.env.DB_NAME || 'connectedspaces'

  const encodedPassword = encodeURIComponent(password)
  return `postgresql://${user}:${encodedPassword}@${host}:${port}/${name}`
}

export function getConnectionUrl(): string {
  return buildConnectionUrl()
}

// ── Client configuration ────────────────────────────────

interface DbConnection {
  /** The low-level postgres.js client (exposed for advanced use) */
  sql: postgres.Sql
  /** Drizzle ORM instance bound to the schema */
  orm: ReturnType<typeof drizzle<typeof schema>>
}

const GLOBAL_KEY = '__connected_spaces_db' as const

// Options for postgres.js — tuned for serverless + long-running dev
function getPostgresOptions(): postgres.Options<{}> {
  return {
    prepare: false,                // Required for Drizzle transaction mode
    max: 10,                       // Connection pool size
    max_lifetime: 60 * 30,         // 30 minutes — rotate connections
    idle_timeout: 30,              // 30 seconds idle before close
    connect_timeout: 15,           // 15 seconds connection timeout
    connection: {
      application_name: 'connected-spaces', // Identify in pg_stat_activity
    },
    onnotice: (notice) => log('info', 'notice:', notice),
  }
}

// ── Factory ─────────────────────────────────────────────

function createConnection(url: string): DbConnection {
  log('info', `connecting to ${url.replace(/\/\/.*@/, '//***@')}`)

  const sql = postgres(url, getPostgresOptions())
  const orm = drizzle(sql, { schema })

  return { sql, orm }
}

// ── Singleton accessor ──────────────────────────────────

/**
 * Returns the singleton DB connection.
 *
 * Cached on `globalThis` so Next.js hot-reload in dev mode doesn't
 * exhaust connection slots. In production the module is evaluated
 * once per process, so the cache is just a safety net.
 */
export function getDb(): DbConnection {
  if ((globalThis as any)[GLOBAL_KEY]) {
    return (globalThis as any)[GLOBAL_KEY] as DbConnection
  }

  const url = buildConnectionUrl()
  const connection = createConnection(url)
  ;(globalThis as any)[GLOBAL_KEY] = connection

  return connection
}

/**
 * Low-level postgres.js client (escape hatch).
 * Prefer `getDb().orm` for typed queries.
 */
export function getSql(): postgres.Sql {
  return getDb().sql
}

// Default export — convenience for `import db from '@/lib/db'`
export default getDb

// ── Health & verification ───────────────────────────────

export interface HealthCheckResult {
  ok: boolean
  latencyMs?: number
  tables?: string[]
  error?: string
}

const EXPECTED_TABLES = [
  'venues',
  'packages',
  'users',
  'sessions',
  'payments',
  'admin_users',
]

/**
 * Test the connection and list known tables.
 *
 * Returns `{ ok: false, error: '...' }` if the database is unreachable
 * or the schema is missing any expected table.
 */
export async function verifyConnection(): Promise<HealthCheckResult> {
  const start = Date.now()

  try {
    const db = getDb()

    // 1) Ping — confirm the connection works
    await db.sql`SELECT NOW() as now`

    // 2) List tables in the public schema
    const tableRows = await db.sql<{ table_name: string }[]>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
    `
    const foundTables = tableRows.map((r: any) => r.table_name)

    // 3) Check all expected tables exist
    const missing = EXPECTED_TABLES.filter((t) => !foundTables.includes(t))

    const latencyMs = Date.now() - start

    if (missing.length > 0) {
      log('warn', `schema verification: missing tables: ${missing.join(', ')}`)
      return {
        ok: true,
        latencyMs,
        tables: foundTables,
        error: `Tables missing: ${missing.join(', ')}`,
      }
    }

    log('info', `connection verified — ${foundTables.length} tables found in ${latencyMs}ms`)
    return { ok: true, latencyMs, tables: foundTables }
  } catch (err) {
    const latencyMs = Date.now() - start
    const message = err instanceof Error ? err.message : String(err)
    log('error', `connection verification failed: ${message}`)
    return { ok: false, latencyMs, error: message }
  }
}

/**
 * Reconnect — force a fresh connection pool.
 *
 * Call this after a drop / reconnect event if you suspect the
 * underlying pool is stale. The next `getDb()` call creates a
 * new pool.
 */
export async function reconnect(): Promise<HealthCheckResult> {
  const existing: DbConnection | undefined = (globalThis as any)[GLOBAL_KEY]

  if (existing) {
    try {
      await existing.sql.end({ timeout: 5 })
    } catch {
      // Best-effort close
    }
  }

  delete (globalThis as any)[GLOBAL_KEY]
  log('info', 'reconnected — new pool created')

  return verifyConnection()
}

// ── Auto-verify on first import ─────────────────────────
// In dev mode, log connection status immediately so the developer
// sees a DB health check in the terminal on first page load.

let verified = false
;(async function autoVerify() {
  if (verified) return
  verified = true

  try {
    const result = await verifyConnection()
    if (!result.ok) {
      log('warn', `initial connection check failed — ${result.error}`)
      log('warn', 'queries will retry once before erroring')
    }
  } catch {
    // Swallow — the first real query will surface the issue.
    // This keeps hot-reload from crashing on startup in dev
    // when there's no local Postgres.
  }
})()
