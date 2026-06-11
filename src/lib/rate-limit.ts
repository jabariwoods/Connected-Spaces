/**
 * Reusable rate limiting module for Next.js API routes.
 *
 * Supports multiple storage backends:
 *  - In-memory (default — fine for single-instance dev/small deployments)
 *  - Redis (production — survives restarts, scales across instances)
 *
 * Apply to any route via the `withRateLimit` higher-order function:
 *
 * @example
 *   import { withRateLimit } from '@/lib/rate-limit'
 *
 *   export const POST = withRateLimit(
 *     { maxRequests: 5, windowMs: 15 * 60 * 1000 },
 *     async (request: NextRequest) => {
 *       // … handle the request
 *     }
 *   )
 *
 * Or use the factory directly for custom store or key extraction:
 *
 * @example
 *   import { rateLimiter, createRedisStore } from '@/lib/rate-limit'
 *
 *   const limiter = rateLimiter({
 *     maxRequests: 10,
 *     windowMs: 60_000,
 *     store: createRedisStore(),
 *   })
 *
 *   const result = await limiter.checkAsync(request)
 */

import { NextRequest, NextResponse } from 'next/server'

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface RateLimitConfig {
  /** Max requests allowed within the window */
  maxRequests: number
  /** Window duration in milliseconds */
  windowMs: number
  /** Optional: custom key extractor — defaults to IP from headers */
  keyExtractor?: (request: Request) => string
  /** Optional: storage backend (defaults to in-memory) */
  store?: RateLimitStore | AsyncRateLimitStore
  /** Optional: Redis URL override — if set, creates an implicit Redis store */
  redisUrl?: string
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetMs: number
  error: string | null
  headers: Record<string, string>
}

/** Synchronous store interface (default in-memory store) */
export interface RateLimitStore {
  get(key: string): { count: number; resetAt: number } | undefined
  set(key: string, entry: { count: number; resetAt: number }): void
  delete(key: string): void
  clear(): void
}

/** Async store interface (Redis, external caches, etc.) */
export interface AsyncRateLimitStore {
  get(key: string): Promise<{ count: number; resetAt: number } | undefined>
  set(key: string, entry: { count: number; resetAt: number }): Promise<void>
  delete(key: string): Promise<void>
  clear(): Promise<void>
}

/** Rate-limiter object returned by the factory */
export interface RateLimiter {
  check(request: Request): RateLimitResult
  checkAsync(request: Request): Promise<RateLimitResult>
  store: RateLimitStore | AsyncRateLimitStore
}

/* ------------------------------------------------------------------ */
/*  Default in-memory store                                            */
/* ------------------------------------------------------------------ */

export function createInMemoryStore(): RateLimitStore {
  const store = new Map<string, { count: number; resetAt: number }>()

  // Periodically purge expired entries (every 60 s) to avoid memory leak
  const interval = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of store) {
      if (now > entry.resetAt) store.delete(key)
    }
  }, 60_000)

  // Allow the timer to keep the process alive; unref so it doesn't block
  // shutdown in tests or serverless.
  if (typeof interval.unref === 'function') interval.unref()

  return {
    get(key: string) {
      const entry = store.get(key)
      if (!entry) return undefined
      if (Date.now() > entry.resetAt) {
        store.delete(key)
        return undefined
      }
      return entry
    },
    set(key: string, entry: { count: number; resetAt: number }) {
      store.set(key, entry)
    },
    delete(key: string) {
      store.delete(key)
    },
    clear() {
      store.clear()
    },
  }
}

/* ------------------------------------------------------------------ */
/*  Redis store                                                        */
/* ------------------------------------------------------------------ */

/**
 * Create an async Redis-backed store.
 *
 * Reads `REDIS_URL` from the environment by default, or accepts an
 * explicit URL.  Returns `null` if Redis is not configured — callers
 * should fall back to the in-memory store.
 *
 * The store uses Redis SETEX (TTL on the key itself) and encodes the
 * entry as JSON so the counter survives restarts.
 */
export function createRedisStore(
  redisUrl?: string,
): AsyncRateLimitStore | null {
  const url = redisUrl || process.env.REDIS_URL
  if (!url) return null

  let Redis: typeof import('ioredis').default

  try {
    // Dynamic import so the module doesn't crash when ioredis isn't installed
    // Use require for CommonJS compatibility with ioredis
    Redis = require('ioredis').default || require('ioredis')
  } catch {
    console.warn('[RATE-LIMIT] ioredis not available — Redis store disabled')
    return null
  }

  const client = new Redis(url, {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 5) return null // give up after 5 retries
      return Math.min(times * 200, 2000)
    },
    lazyConnect: true, // don't connect until first operation
    enableOfflineQueue: false, // fail fast if disconnected
  })

  // Suppress noise from connection attempts
  client.on('error', () => {
    /* Redis errors are handled per-operation */
  })

  return {
    async get(key: string) {
      try {
        const raw = await client.get(`ratelimit:${key}`)
        if (!raw) return undefined
        return JSON.parse(raw) as { count: number; resetAt: number }
      } catch {
        return undefined
      }
    },

    async set(key: string, entry: { count: number; resetAt: number }) {
      try {
        const ttl = Math.max(1, Math.ceil((entry.resetAt - Date.now()) / 1000))
        await client.setex(`ratelimit:${key}`, ttl, JSON.stringify(entry))
      } catch {
        // Store failure — request proceeds without rate-limit tracking
      }
    },

    async delete(key: string) {
      try {
        await client.del(`ratelimit:${key}`)
      } catch {
        // Best-effort
      }
    },

    async clear() {
      try {
        const keys = await client.keys('ratelimit:*')
        if (keys.length > 0) await client.del(...keys)
      } catch {
        // Best-effort
      }
    },
  }
}

/* ------------------------------------------------------------------ */
/*  Default IP extractor                                               */
/* ------------------------------------------------------------------ */

export function extractIPFromRequest(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    // Take the first IP in the chain
    const ip = forwarded.split(',')[0].trim()
    if (ip) return ip
  }
  // Fall back to a synthetic ID when no IP is available (local dev, etc.)
  return 'unknown-ip'
}

/* ------------------------------------------------------------------ */
/*  Async store detection helper                                       */
/* ------------------------------------------------------------------ */

function isAsyncStore(
  store: RateLimitStore | AsyncRateLimitStore,
): store is AsyncRateLimitStore {
  return (store as AsyncRateLimitStore).get.constructor.name === 'AsyncFunction'
}

/* ------------------------------------------------------------------ */
/*  Limiter factory                                                    */
/* ------------------------------------------------------------------ */

/**
 * Create a rate limiter instance with configurable limits and backend.
 *
 * When no `store` is provided it defaults to the in-memory store.
 * If `redisUrl` is set and no `store` is provided it creates a Redis store.
 * Both `check` (sync) and `checkAsync` (async) methods are available —
 * use the one that matches your store type.
 */
export function rateLimiter(config: RateLimitConfig): RateLimiter {
  const { maxRequests, windowMs, keyExtractor = extractIPFromRequest } = config

  // Resolve store: explicit > redisUrl > default in-memory
  const store: RateLimitStore | AsyncRateLimitStore =
    config.store || (config.redisUrl
      ? createRedisStore(config.redisUrl) || createInMemoryStore()
      : createInMemoryStore())

  const storeIsAsync = isAsyncStore(store)

  function buildHeaders(remaining: number, resetMs: number): Record<string, string> {
    return {
      'x-ratelimit-limit': String(maxRequests),
      'x-ratelimit-remaining': String(remaining),
      'x-ratelimit-reset': String(Math.ceil((Date.now() + resetMs) / 1000)),
      'retry-after': String(Math.ceil(resetMs / 1000)),
    }
  }

  function createResult(
    allowed: boolean,
    count: number,
    resetAt: number,
  ): { result: RateLimitResult; entry: { count: number; resetAt: number } } {
    const now = Date.now()
    const resetMs = Math.max(0, resetAt - now)
    const remaining = allowed ? Math.max(0, maxRequests - count) : 0

    return {
      result: {
        allowed,
        remaining,
        resetMs,
        error: allowed
          ? null
          : `Too many requests. Try again in ${Math.ceil(resetMs / 1000)} seconds.`,
        headers: buildHeaders(remaining, resetMs),
      },
      entry: { count, resetAt },
    }
  }

  function handleEntry(
    entry: { count: number; resetAt: number } | undefined,
    now: number,
  ): { result: RateLimitResult; shouldSet: boolean; entry: { count: number; resetAt: number } } {
    if (!entry) {
      // First request — prime a new entry
      return {
        ...createResult(true, 1, now + windowMs),
        shouldSet: true,
      }
    }

    if (now > entry.resetAt) {
      // Window expired — reset
      return {
        ...createResult(true, 1, now + windowMs),
        shouldSet: true,
      }
    }

    if (entry.count >= maxRequests) {
      // Blocked
      return {
        result: {
          allowed: false,
          remaining: 0,
          resetMs: Math.max(0, entry.resetAt - now),
          error: `Too many requests. Try again in ${Math.ceil(Math.max(0, entry.resetAt - now) / 1000)} seconds.`,
          headers: buildHeaders(0, Math.max(0, entry.resetAt - now)),
        },
        shouldSet: false,
        entry,
      }
    }

    // Increment
    return {
      ...createResult(true, entry.count + 1, entry.resetAt),
      shouldSet: true,
    }
  }

  // ── Sync check (only for sync stores) ──────────────────────────
  function check(request: Request): RateLimitResult {
    if (storeIsAsync) {
      console.warn(
        '[RATE-LIMIT] check() called with an async store — use checkAsync() instead',
      )
    }

    const key = keyExtractor(request)
    const now = Date.now()

    const syncStore = store as RateLimitStore
    const entry = syncStore.get(key)
    const { result, shouldSet, entry: newEntry } = handleEntry(entry, now)

    if (shouldSet) {
      syncStore.set(key, newEntry)
    }

    return result
  }

  // ── Async check (works with both sync and async stores) ────────
  async function checkAsync(request: Request): Promise<RateLimitResult> {
    const key = keyExtractor(request)
    const now = Date.now()

    let entry: { count: number; resetAt: number } | undefined

    if (storeIsAsync) {
      entry = await (store as AsyncRateLimitStore).get(key)
    } else {
      entry = (store as RateLimitStore).get(key)
    }

    const { result, shouldSet, entry: newEntry } = handleEntry(entry, now)

    if (shouldSet) {
      if (storeIsAsync) {
        await (store as AsyncRateLimitStore).set(key, newEntry)
      } else {
        ;(store as RateLimitStore).set(key, newEntry)
      }
    }

    return result
  }

  return { check, checkAsync, store }
}

/* ------------------------------------------------------------------ */
/*  HOF — Higher-order middleware for Next.js App Router               */
/* ------------------------------------------------------------------ */

/**
 * Wraps a Next.js App Router route handler with rate limiting.
 *
 * @example
 *   // app/api/login/route.ts
 *   export const POST = withRateLimit(
 *     { maxRequests: 5, windowMs: 15 * 60 * 1000 },
 *     async (request: NextRequest, { params }: { params: Promise<Record<string, string>> }) => {
 *       const body = await request.json()
 *       return NextResponse.json({ success: true })
 *     }
 *   )
 *
 * The returned function matches the Next.js App Router handler signature
 * so it can be used as a direct export from route.ts files.
 */
export function withRateLimit(
  config: RateLimitConfig,
  handler: (
    request: NextRequest,
    context: { params: Promise<Record<string, string>> },
  ) => Promise<NextResponse>,
): (
  request: NextRequest,
  context: { params: Promise<Record<string, string>> },
) => Promise<NextResponse> {
  const limiter = rateLimiter(config)

  return async (
    request: NextRequest,
    context: { params: Promise<Record<string, string>> },
  ): Promise<NextResponse> => {
    const result = await limiter.checkAsync(request)
    if (!result.allowed) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 429, headers: result.headers },
      )
    }
    return await handler(request, context)
  }
}

/* ------------------------------------------------------------------ */
/*  Convenience: common presets                                        */
/* ------------------------------------------------------------------ */

/** 5 requests per 15 minutes — suitable for login / OTP endpoints */
export const rateLimit = rateLimiter({
  maxRequests: 5,
  windowMs: 15 * 60 * 1000,
  keyExtractor: extractIPFromRequest,
})
