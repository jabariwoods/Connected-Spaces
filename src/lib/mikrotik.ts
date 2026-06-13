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
  port?: number // default 443 for REST API (SSL)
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
  }
}

// ── Production REST API client ─────────────────────────

async function mikrotikRequest(
  config: MikroTikConfig,
  method: string,
  path: string,
  body?: Record<string, unknown>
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
    throw new Error(`MikroTik API error: ${res.status} ${res.statusText}`)
  }

  return res.json()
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
  }
}

// ── Factory ────────────────────────────────────────────

export function createMikroTikClient(config: MikroTikConfig) {
  const isMock = process.env.MIKROTIK_MOCK === 'true'
  console.log(`[MIKROTIK] Using ${isMock ? 'MOCK' : 'REAL'} client for ${config.host}`)
  return isMock ? getMockClient(config) : getRealClient(config)
}

export type MikroTikClient = ReturnType<typeof createMikroTikClient>
