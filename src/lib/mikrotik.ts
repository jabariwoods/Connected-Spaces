/**
 * MikroTik RouterOS API Client
 *
 * In production: Connects to MikroTik RouterOS v7+ REST API.
 * In development: Falls back to mock mode when MIKROTIK_MOCK=true.
 *
 * RouterOS REST API: https://help.mikrotik.com/docs/display/ROS/REST+API
 */

export interface MikroTikConfig {
  host: string
  username: string
  password: string
  port?: number // default 80 for REST API
}

export interface AuthorizeUserParams {
  macAddress: string
  durationSeconds: number
  bandwidthProfile?: string
  userId: string
}

export interface ActiveUser {
  macAddress: string
  uptime: string
  bytesIn: number
  bytesOut: number
}

// ── Mock implementation ────────────────────────────────

const mockActiveUsers: Map<string, ActiveUser> = new Map()

function getMockClient(config: MikroTikConfig) {
  return {
    authorizeUser: async (params: AuthorizeUserParams) => {
      console.log('[MIKROTIK MOCK] Authorize user:', {
        venue: config.host,
        mac: params.macAddress,
        duration: `${params.durationSeconds}s`,
        profile: params.bandwidthProfile ?? 'default',
      })
      mockActiveUsers.set(params.macAddress, {
        macAddress: params.macAddress,
        uptime: '0s',
        bytesIn: 0,
        bytesOut: 0,
      })
      return { success: true, message: 'User authorized (mock)' }
    },

    addIpBindingBypass: async (macAddress: string, comment?: string) => {
      console.log('[MIKROTIK MOCK] Add IP binding bypass:', {
        mac: macAddress,
        comment,
      })
      return { success: true, message: 'IP binding bypass added (mock)' }
    },

    removeIpBinding: async (macAddress: string) => {
      console.log('[MIKROTIK MOCK] Remove IP binding:', macAddress)
      return { success: true, message: 'IP binding removed (mock)' }
    },

    removeUser: async (macAddress: string) => {
      console.log('[MIKROTIK MOCK] Remove user:', macAddress)
      mockActiveUsers.delete(macAddress)
      return { success: true, message: 'User removed (mock)' }
    },

    getActiveUsers: async (): Promise<ActiveUser[]> => {
      return Array.from(mockActiveUsers.values())
    },

    getTrafficStats: async () => {
      return { bytesIn: 0, bytesOut: 0 }
    },

    findMostRecentUnauthenticatedHost: async (): Promise<string | null> => {
      console.log('[MIKROTIK MOCK] findMostRecentUnauthenticatedHost')
      return null
    },

    findMacByIp: async (_ip: string): Promise<string | null> => {
      console.log('[MIKROTIK MOCK] findMacByIp')
      return null
    },
  }
}

// ── Production REST API client ─────────────────────────

async function mikrotikRequest(
  config: MikroTikConfig,
  method: string,
  path: string,
  body?: Record<string, unknown>,
) {
  const url = `http://${config.host}:${config.port ?? 80}/rest/${path}`
  const auth = btoa(`${config.username}:${config.password}`)

  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${auth}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!res.ok) {
    const text = await res.text()
    // ponytail: existing user/binding on same server is harmless — already authorized
    if (method === 'PUT' && (text.includes('already have user') || text.includes('already exists'))) {
      return { already_exists: true }
    }
    throw new Error(`MikroTik API error: ${res.status} ${res.statusText} — ${text}`)
  }

  const text = await res.text()
  if (!text) return {}
  return JSON.parse(text)
}

function getRealClient(config: MikroTikConfig) {
  return {
    authorizeUser: async (params: AuthorizeUserParams) => {
      const hours = Math.floor(params.durationSeconds / 3600)
      const minutes = Math.floor((params.durationSeconds % 3600) / 60)
      const seconds = params.durationSeconds % 60
      const limitUptime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

      const body: Record<string, string> = {
        name: `user_${params.userId.replace(/-/g, '')}`,
        'limit-uptime': limitUptime,
        profile: params.bandwidthProfile ?? 'default',
      }

      // Only add MAC address if it looks like a real MAC (not 'auto')
      if (params.macAddress && params.macAddress !== 'auto') {
        body['mac-address'] = params.macAddress
      }

      await mikrotikRequest(config, 'PUT', 'ip/hotspot/user', body)
      return { success: true, message: 'User authorized on router' }
    },

    addIpBindingBypass: async (macAddress: string, comment?: string) => {
      const body: Record<string, string> = {
        'mac-address': macAddress,
        type: 'bypassed',
      }
      if (comment) {
        body.comment = comment
      }
      await mikrotikRequest(config, 'PUT', 'ip/hotspot/ip-binding', body)
      return { success: true, message: 'IP binding bypass added' }
    },

    removeIpBinding: async (macAddress: string) => {
      // Find binding by MAC and remove it
      const bindings = await mikrotikRequest(config, 'GET', 'ip/hotspot/ip-binding') as any[]
      const binding = bindings.find((b: any) => b['mac-address']?.toLowerCase() === macAddress.toLowerCase())
      if (binding) {
        await mikrotikRequest(config, 'DELETE', `ip/hotspot/ip-binding/${binding['.id']}`)
        return { success: true, message: 'IP binding removed' }
      }
      return { success: false, message: 'Binding not found' }
    },

    removeUser: async (macAddress: string) => {
      // Find user by MAC and remove them
      const users = await mikrotikRequest(config, 'GET', 'ip/hotspot/user') as any[]
      const user = users.find((u: any) => u['mac-address'] === macAddress)
      if (user) {
        return mikrotikRequest(config, 'DELETE', `ip/hotspot/user/${user['.id']}`)
      }
      return { success: false, message: 'User not found' }
    },

    getActiveUsers: async (): Promise<ActiveUser[]> => {
      const users = await mikrotikRequest(config, 'GET', 'ip/hotspot/active')
      return (users as any[]).map((u: any) => ({
        macAddress: u['mac-address'],
        uptime: u.uptime,
        bytesIn: parseInt(u['bytes-in'] ?? '0'),
        bytesOut: parseInt(u['bytes-out'] ?? '0'),
      }))
    },

    getTrafficStats: async () => {
      return mikrotikRequest(config, 'GET', 'interface/monitor-traffic')
    },

    findMostRecentUnauthenticatedHost: async (): Promise<string | null> => {
      const hosts = await mikrotikRequest(config, 'GET', 'ip/hotspot/host') as any[]
      // Find unauthenticated hosts (status is empty/null or '?')
      const unauth = hosts
        .filter((h: any) => {
          const s = h['status'] || ''
          return s === '' || s === '?' || s === null
        })
        // Sort by idle-time descending (most recent first)
        .sort((a: any, b: any) => {
          const aIdle = parseIdleTime(a['idle-time'] || '0s')
          const bIdle = parseIdleTime(b['idle-time'] || '0s')
          return aIdle - bIdle
        })

      if (unauth.length === 0) return null
      const mac = unauth[0]['mac-address']
      if (!mac || mac === '') return null
      return mac
    },

    findMacByIp: async (ip: string): Promise<string | null> => {
      const hosts = await mikrotikRequest(config, 'GET', 'ip/hotspot/host') as any[]
      const host = hosts.find((h: any) => h['address'] === ip)
      if (!host) return null
      const mac = host['mac-address']
      if (!mac || mac === '') return null
      return mac
    },
  }
}

// Parse RouterOS idle-time string like "5m30s" into seconds
function parseIdleTime(time: string): number {
  let total = 0
  const match = time.match(/(\d+)([hmsd])/g)
  if (!match) return 0
  for (const part of match) {
    const val = parseInt(part)
    const unit = part.slice(-1)
    switch (unit) {
      case 'd': total += val * 86400; break
      case 'h': total += val * 3600; break
      case 'm': total += val * 60; break
      case 's': total += val; break
    }
  }
  return total
}

// ── Factory ────────────────────────────────────────────

export function createMikroTikClient(config: MikroTikConfig) {
  const isMock = process.env.MIKROTIK_MOCK === 'true'
  console.log(`[MIKROTIK] Using ${isMock ? 'MOCK' : 'REAL'} client for ${config.host}`)
  return isMock ? getMockClient(config) : getRealClient(config)
}

export type MikroTikClient = ReturnType<typeof createMikroTikClient>