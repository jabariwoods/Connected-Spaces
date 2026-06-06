/**
 * Format time remaining in seconds to a human-readable string
 */
export function formatTimeRemaining(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const parts: string[] = []
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`)
  return parts.join(' ')
}

/**
 * Generate a random OTP code
 */
export function generateOTP(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

/**
 * Format phone number for M-Pesa (remove + and spaces)
 */
export function formatPhoneForMpesa(phone: string): string {
  return phone.replace(/[^0-9]/g, '')
}

/**
 * Format phone number for display
 */
export function formatPhone(phone: string): string {
  // +26650123456 → +266 50 123 456
  const cleaned = phone.replace(/[^0-9]/g, '')
  if (cleaned.startsWith('266') && cleaned.length === 12) {
    return `+266 ${cleaned.slice(3, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`
  }
  return phone
}
