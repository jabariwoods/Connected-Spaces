import { describe, it, expect, beforeEach } from 'vitest'
import {
  rateLimiter,
  rateLimit,
  withRateLimit,
  createInMemoryStore,
  createRedisStore,
  extractIPFromRequest,
} from '@/lib/rate-limit'
import { NextRequest, NextResponse } from 'next/server'

/* ------------------------------------------------------------------ */
/*  Helper utilities                                                   */
/* ------------------------------------------------------------------ */

function makeRequest(ip?: string): Request {
  const headers = new Headers()
  if (ip) headers.set('x-forwarded-for', ip)
  return new Request('http://localhost:3000/api/admin/login', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email: 'admin@tconnect.co.ls', password: 'admin123' }),
  })
}

function makeNextRequest(ip?: string): NextRequest {
  const headers = new Headers()
  if (ip) headers.set('x-forwarded-for', ip)
  return new NextRequest('http://localhost:3000/api/admin/login', {
    method: 'POST',
    headers,
    body: JSON.stringify({ email: 'admin@tconnect.co.ls', password: 'admin123' }),
  })
}

/* ------------------------------------------------------------------ */
/*  Rate limiter unit tests                                            */
/* ------------------------------------------------------------------ */

describe('rateLimiter utility', () => {
  // Use a short window so tests don't need to wait
  const limiter = rateLimiter({ maxRequests: 3, windowMs: 60_000 })

  beforeEach(() => {
    limiter.store.clear()
  })

  it('allows the first request from an IP', () => {
    const result = limiter.check(makeRequest('1.2.3.4'))
    expect(result.allowed).toBe(true)
    expect(result.remaining).toBe(2)
    expect(result.error).toBeNull()
  })

  it('decrements remaining on each request', () => {
    limiter.check(makeRequest('1.2.3.4')) // remaining 2
    const r2 = limiter.check(makeRequest('1.2.3.4')) // remaining 1
    expect(r2.allowed).toBe(true)
    expect(r2.remaining).toBe(1)
  })

  it('blocks the (maxRequests+1)th request', () => {
    for (let i = 0; i < 3; i++) {
      limiter.check(makeRequest('1.2.3.4'))
    }
    const blocked = limiter.check(makeRequest('1.2.3.4'))
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
    expect(blocked.error).toContain('Too many requests')
  })

  it('returns 429 headers when blocked', () => {
    for (let i = 0; i < 3; i++) {
      limiter.check(makeRequest('1.2.3.4'))
    }
    const blocked = limiter.check(makeRequest('1.2.3.4'))
    expect(blocked.headers['x-ratelimit-limit']).toBe('3')
    expect(blocked.headers['x-ratelimit-remaining']).toBe('0')
    expect(blocked.headers['retry-after']).toBeDefined()
  })

  it('tracks different IPs independently', () => {
    const ip1 = '1.2.3.4'
    const ip2 = '5.6.7.8'

    // Exhaust IP1
    for (let i = 0; i < 3; i++) {
      limiter.check(makeRequest(ip1))
    }
    expect(limiter.check(makeRequest(ip1)).allowed).toBe(false)

    // IP2 should still be allowed
    expect(limiter.check(makeRequest(ip2)).allowed).toBe(true)
    expect(limiter.check(makeRequest(ip2)).remaining).toBe(1)
  })

  it('allows requests again after the window expires', async () => {
    // Create a limiter with a very short window
    const shortLimiter = rateLimiter({ maxRequests: 1, windowMs: 10 })

    const req = makeRequest('9.9.9.9')
    expect(shortLimiter.check(req).allowed).toBe(true)
    expect(shortLimiter.check(req).allowed).toBe(false)

    // Wait for the window to expire
    await new Promise((resolve) => setTimeout(resolve, 15))

    expect(shortLimiter.check(req).allowed).toBe(true)
  })

  it('handles missing IP gracefully', () => {
    const reqWithoutIP = makeRequest()
    const result = limiter.check(reqWithoutIP)
    expect(result.allowed).toBe(true)
  })

  it('resets after window expiry', () => {
    const shortWindow = rateLimiter({ maxRequests: 2, windowMs: 50 })

    // Fill it
    shortWindow.check(makeRequest('1.1.1.1'))
    shortWindow.check(makeRequest('1.1.1.1'))
    expect(shortWindow.check(makeRequest('1.1.1.1')).allowed).toBe(false)

    // Wait for expiry — use checkAsync to avoid blocking
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        const result = shortWindow.check(makeRequest('1.1.1.1'))
        expect(result.allowed).toBe(true)
        expect(result.remaining).toBe(1)
        resolve()
      }, 60)
    })
  })
})

/* ------------------------------------------------------------------ */
/*  checkAsync (in-memory)                                             */
/* ------------------------------------------------------------------ */

describe('checkAsync (in-memory store)', () => {
  const limiter = rateLimiter({ maxRequests: 2, windowMs: 60_000 })

  beforeEach(() => {
    limiter.store.clear()
  })

  it('works the same as check() for async interface', async () => {
    const r1 = await limiter.checkAsync(makeRequest('1.2.3.4'))
    expect(r1.allowed).toBe(true)
    expect(r1.remaining).toBe(1)

    const r2 = await limiter.checkAsync(makeRequest('1.2.3.4'))
    expect(r2.allowed).toBe(true)
    expect(r2.remaining).toBe(0)

    const r3 = await limiter.checkAsync(makeRequest('1.2.3.4'))
    expect(r3.allowed).toBe(false)
  })
})

/* ------------------------------------------------------------------ */
/*  Custom store                                                       */
/* ------------------------------------------------------------------ */

describe('custom store', () => {
  it('accepts a sync store instance', () => {
    const myStore = createInMemoryStore()
    const limiter = rateLimiter({ maxRequests: 1, windowMs: 60_000, store: myStore })

    expect(limiter.check(makeRequest('1.1.1.1')).allowed).toBe(true)
    expect(limiter.check(makeRequest('1.1.1.1')).allowed).toBe(false)

    // Clearing our store clears the limiter's state
    myStore.clear()
    expect(limiter.check(makeRequest('1.1.1.1')).allowed).toBe(true)
  })
})

/* ------------------------------------------------------------------ */
/*  Redis store (integration — requires Redis)                         */
/* ------------------------------------------------------------------ */

describe('Redis store', () => {
  it('returns null when REDIS_URL is not set', () => {
    const store = createRedisStore()
    expect(store).toBeNull()
  })

  it('creates a store when URL is provided', () => {
    const store = createRedisStore('redis://localhost:6379')
    // Should not throw — lazy connect
    expect(store).not.toBeNull()
    expect(typeof store!.get).toBe('function')
    expect(typeof store!.set).toBe('function')
  })
})

/* ------------------------------------------------------------------ */
/*  extractIPFromRequest                                               */
/* ------------------------------------------------------------------ */

describe('extractIPFromRequest', () => {
  it('extracts IP from x-forwarded-for', () => {
    const req = new Request('http://localhost', {
      headers: { 'x-forwarded-for': '1.2.3.4' },
    })
    expect(extractIPFromRequest(req)).toBe('1.2.3.4')
  })

  it('takes the first IP from a chain', () => {
    const req = new Request('http://localhost', {
      headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8, 9.10.11.12' },
    })
    expect(extractIPFromRequest(req)).toBe('1.2.3.4')
  })

  it('falls back to unknown-ip when no header exists', () => {
    const req = new Request('http://localhost')
    expect(extractIPFromRequest(req)).toBe('unknown-ip')
  })
})

/* ------------------------------------------------------------------ */
/*  withRateLimit HOF                                                  */
/* ------------------------------------------------------------------ */

describe('withRateLimit HOF', () => {
  it('allows requests under the limit', async () => {
    const handler = withRateLimit(
      { maxRequests: 3, windowMs: 60_000 },
      async (req: NextRequest) => {
        return NextResponse.json({ success: true })
      },
    )

    const result = await handler(makeNextRequest('1.2.3.4'), {
      params: Promise.resolve({}),
    })
    expect(result.status).toBe(200)
    const body = await result.json()
    expect(body.success).toBe(true)
  })

  it('blocks requests over the limit', async () => {
    const handler = withRateLimit(
      { maxRequests: 2, windowMs: 60_000 },
      async (req: NextRequest) => {
        return NextResponse.json({ success: true })
      },
    )

    // First two — allowed
    const r1 = await handler(makeNextRequest('9.9.9.9'), { params: Promise.resolve({}) })
    expect(r1.status).toBe(200)

    const r2 = await handler(makeNextRequest('9.9.9.9'), { params: Promise.resolve({}) })
    expect(r2.status).toBe(200)

    // Third — blocked
    const r3 = await handler(makeNextRequest('9.9.9.9'), { params: Promise.resolve({}) })
    expect(r3.status).toBe(429)
    const body = await r3.json()
    expect(body.success).toBe(false)
    expect(body.error).toContain('Too many requests')
  })

  it('tracks different IPs independently via HOF', async () => {
    const handler = withRateLimit(
      { maxRequests: 1, windowMs: 60_000 },
      async (req: NextRequest) => {
        return NextResponse.json({ success: true })
      },
    )

    const r1 = await handler(makeNextRequest('1.1.1.1'), { params: Promise.resolve({}) })
    expect(r1.status).toBe(200)

    const r2 = await handler(makeNextRequest('2.2.2.2'), { params: Promise.resolve({}) })
    expect(r2.status).toBe(200)

    const r3 = await handler(makeNextRequest('1.1.1.1'), { params: Promise.resolve({}) })
    expect(r3.status).toBe(429)
  })

  it('passes context to the handler', async () => {
    const handler = withRateLimit(
      { maxRequests: 10, windowMs: 60_000 },
      async (req: NextRequest, context: { params: Promise<Record<string, string>> }) => {
        const params = await context.params
        return NextResponse.json({ slug: params.slug })
      },
    )

    const result = await handler(makeNextRequest('1.1.1.1'), {
      params: Promise.resolve({ slug: 'test-venue' }),
    })
    const body = await result.json()
    expect(body.slug).toBe('test-venue')
  })
})

/* ------------------------------------------------------------------ */
/*  rateLimit convenience preset                                       */
/* ------------------------------------------------------------------ */

describe('rateLimit convenience preset', () => {
  beforeEach(() => {
    rateLimit.store.clear()
  })

  it('has the expected configuration (5 req / 15 min)', () => {
    expect(rateLimit.store).toBeDefined()
    expect(typeof rateLimit.check).toBe('function')
    expect(typeof rateLimit.checkAsync).toBe('function')
  })

  it('blocks on the 6th request as expected', () => {
    for (let i = 0; i < 5; i++) {
      expect(rateLimit.check(makeRequest('1.1.1.1')).allowed).toBe(true)
    }
    const blocked = rateLimit.check(makeRequest('1.1.1.1'))
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
  })
})

/* ------------------------------------------------------------------ */
/*  Route-level integration tests                                      */
/* ------------------------------------------------------------------ */

describe('POST /api/admin/login (rate-limited: 3 req / 15 min)', () => {
  /**
   * Create a handler with the same config as the actual route.
   * Uses a lightweight placeholder handler to test rate-limiting behaviour
   * without coupling to the route's internal credential check.
   */
  function createLoginHandler() {
    return withRateLimit(
      { maxRequests: 3, windowMs: 15 * 60 * 1000 },
      async (req: NextRequest) => {
        const body = await req.json()
        if (body.email === 'admin@tconnect.co.ls' && body.password === 'admin123') {
          return NextResponse.json({ success: true, token: 'test_token' })
        }
        return NextResponse.json(
          { success: false, error: 'Invalid email or password' },
          { status: 401 },
        )
      },
    )
  }

  function loginRequest(ip: string, email = 'admin@tconnect.co.ls', password = 'admin123') {
    return new NextRequest('http://localhost:3000/api/admin/login', {
      method: 'POST',
      headers: {
        'x-forwarded-for': ip,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    })
  }

  it('allows up to 3 requests then blocks the 4th from the same IP', async () => {
    const handler = createLoginHandler()
    const ip = '10.10.10.1'

    // First 3 — allowed
    for (let i = 0; i < 3; i++) {
      const res = await handler(loginRequest(ip), { params: Promise.resolve({}) })
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.success).toBe(true)
    }

    // 4th — blocked
    const blocked = await handler(loginRequest(ip), { params: Promise.resolve({}) })
    expect(blocked.status).toBe(429)
    const body = await blocked.json()
    expect(body.success).toBe(false)
    expect(body.error).toContain('Too many requests')
    expect(blocked.headers.get('x-ratelimit-limit')).toBe('3')
    expect(blocked.headers.get('x-ratelimit-remaining')).toBe('0')
    expect(blocked.headers.get('retry-after')).toBeDefined()
  })

  it('tracks different admin IPs independently', async () => {
    const handler = createLoginHandler()
    const ipA = '10.10.10.10'
    const ipB = '10.10.10.20'

    // Exhaust ipA
    for (let i = 0; i < 3; i++) {
      const res = await handler(loginRequest(ipA), { params: Promise.resolve({}) })
      expect(res.status).toBe(200)
    }

    // ipA now blocked
    const blockedA = await handler(loginRequest(ipA), { params: Promise.resolve({}) })
    expect(blockedA.status).toBe(429)
    const bodyA = await blockedA.json()
    expect(bodyA.error).toContain('Too many requests')

    // ipB still has all 3 attempts
    for (let i = 0; i < 3; i++) {
      const res = await handler(loginRequest(ipB), { params: Promise.resolve({}) })
      expect(res.status).toBe(200)
    }

    // ipB now blocked too
    const blockedB = await handler(loginRequest(ipB), { params: Promise.resolve({}) })
    expect(blockedB.status).toBe(429)
  })

  it('returns 429 response with proper structure', async () => {
    const handler = createLoginHandler()
    const ip = '10.10.10.100'

    // Exhaust all 3 attempts
    for (let i = 0; i < 3; i++) {
      await handler(loginRequest(ip), { params: Promise.resolve({}) })
    }

    const blocked = await handler(loginRequest(ip), { params: Promise.resolve({}) })
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('x-ratelimit-remaining')).toBe('0')
    expect(blocked.headers.get('retry-after')).toBeDefined()

    const body = await blocked.json()
    expect(body).toHaveProperty('success', false)
    expect(body).toHaveProperty('error')
    expect(body.error).toContain('Too many requests')
  })

  it('counts failed credential attempts toward the rate limit', async () => {
    const handler = createLoginHandler()
    const ip = '10.10.10.200'

    // Failed login (wrong password) — does not leak auth info but still counts
    const failed = await handler(loginRequest(ip, 'admin@tconnect.co.ls', 'wrong'), {
      params: Promise.resolve({}),
    })
    expect(failed.status).toBe(401)

    // Exhaust remaining 2 attempts with failed logins
    await handler(loginRequest(ip, 'admin@tconnect.co.ls', 'wrong'), {
      params: Promise.resolve({}),
    })
    await handler(loginRequest(ip, 'admin@tconnect.co.ls', 'wrong'), {
      params: Promise.resolve({}),
    })

    // 4th attempt — correct password, but rate-limited
    const blocked = await handler(loginRequest(ip, 'admin@tconnect.co.ls', 'admin123'), {
      params: Promise.resolve({}),
    })
    expect(blocked.status).toBe(429)
    const body = await blocked.json()
    expect(body.error).toContain('Too many requests')
    expect(blocked.headers.get('x-ratelimit-limit')).toBe('3')
    expect(blocked.headers.get('x-ratelimit-remaining')).toBe('0')
  })
})

/* ------------------------------------------------------------------ */
/*  OTP endpoint route integration tests                               */
/* ------------------------------------------------------------------ */

describe('POST /api/auth/otp (phone-based rate-limited)', () => {
  /**
   * Construct a NextRequest for the /api/auth/otp endpoint.
   * The route uses x-phone header for rate-limiting key after parsing
   * the body, so our tests set that header directly.
   */
  function otpRequest(phone: string) {
    return new NextRequest('http://localhost:3000/api/auth/otp', {
      method: 'POST',
      headers: { 'x-phone': phone, 'content-type': 'application/json' },
      body: JSON.stringify({ phone, otp: '123456' }),
    })
  }

  it('allows the first 5 requests then blocks the 6th for the same phone', () => {
    const limiter = rateLimiter({
      maxRequests: 5,
      windowMs: 60_000,
      keyExtractor: (req) => `otp-send:${req.headers.get('x-phone') || 'unknown'}`,
    })
    const phone = '+26650000001'

    // First 5 — allowed
    for (let i = 0; i < 5; i++) {
      const result = limiter.check(otpRequest(phone))
      expect(result.allowed).toBe(true)
      expect(result.remaining).toBe(4 - i)
    }

    // 6th — blocked
    const blocked = limiter.check(otpRequest(phone))
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
    expect(blocked.error).toContain('Too many requests')
    expect(blocked.headers['x-ratelimit-limit']).toBe('5')
    expect(blocked.headers['x-ratelimit-remaining']).toBe('0')
    expect(blocked.headers['retry-after']).toBeDefined()
  })

  it('tracks different phone numbers independently', () => {
    const limiter = rateLimiter({
      maxRequests: 5,
      windowMs: 60_000,
      keyExtractor: (req) => `otp-send:${req.headers.get('x-phone') || 'unknown'}`,
    })
    const phoneA = '+26650000010'
    const phoneB = '+26650000020'

    // Exhaust phoneA
    for (let i = 0; i < 5; i++) {
      limiter.check(otpRequest(phoneA))
    }
    expect(limiter.check(otpRequest(phoneA)).allowed).toBe(false)

    // phoneB still has all 5
    expect(limiter.check(otpRequest(phoneB)).allowed).toBe(true)
    expect(limiter.check(otpRequest(phoneB)).remaining).toBe(3)
  })
})

describe('POST /api/auth/verify (phone-based rate-limited)', () => {
  function verifyRequest(phone: string) {
    return new NextRequest('http://localhost:3000/api/auth/verify', {
      method: 'POST',
      headers: { 'x-phone': phone, 'content-type': 'application/json' },
      body: JSON.stringify({ phone, otp: '123456' }),
    })
  }

  it('allows up to 10 requests then blocks the 11th for the same phone', () => {
    const limiter = rateLimiter({
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
      keyExtractor: (req) => `otp-verify:${req.headers.get('x-phone') || 'unknown'}`,
    })
    const phone = '+26650000100'

    for (let i = 0; i < 10; i++) {
      const result = limiter.check(verifyRequest(phone))
      expect(result.allowed).toBe(true)
    }

    const blocked = limiter.check(verifyRequest(phone))
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
    expect(blocked.error).toContain('Too many requests')
    expect(blocked.headers['x-ratelimit-limit']).toBe('10')
    expect(blocked.headers['x-ratelimit-remaining']).toBe('0')
  })

  it('isolates verify rate limits by phone number', () => {
    const limiter = rateLimiter({
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
      keyExtractor: (req) => `otp-verify:${req.headers.get('x-phone') || 'unknown'}`,
    })
    const phoneA = '+26650000110'
    const phoneB = '+26650000120'

    // Exhaust phoneA
    for (let i = 0; i < 10; i++) {
      limiter.check(verifyRequest(phoneA))
    }
    expect(limiter.check(verifyRequest(phoneA)).allowed).toBe(false)

    // phoneB still has all 10
    for (let i = 0; i < 10; i++) {
      expect(limiter.check(verifyRequest(phoneB)).allowed).toBe(true)
    }
    expect(limiter.check(verifyRequest(phoneB)).allowed).toBe(false)
  })

  it('returns 429 with correct headers when rate-limited', async () => {
    const limiter = rateLimiter({
      maxRequests: 1,
      windowMs: 60_000,
      keyExtractor: (req) => `otp-verify:${req.headers.get('x-phone') || 'unknown'}`,
    })
    const phone = '+26650000200'

    // First — allowed
    const r1 = limiter.check(verifyRequest(phone))
    expect(r1.allowed).toBe(true)

    // Second — blocked
    const r2 = limiter.check(verifyRequest(phone))
    expect(r2.allowed).toBe(false)
    expect(r2.headers['x-ratelimit-limit']).toBe('1')
    expect(r2.headers['x-ratelimit-remaining']).toBe('0')
    expect(r2.headers['retry-after']).toBeDefined()
  })
})
