/**
 * Shared in-memory OTP store (DEV only)
 * In production, replace with Redis.
 */

interface OtpEntry {
  otp: string
  expires: number
}

const store = new Map<string, OtpEntry>()

export function setOtp(phone: string, otp: string, ttlMs = 300000): void {
  store.set(phone, { otp, expires: Date.now() + ttlMs })
}

export function getOtp(phone: string): OtpEntry | undefined {
  return store.get(phone)
}

export function deleteOtp(phone: string): void {
  store.delete(phone)
}
