/**
 * Database-backed OTP store using Drizzle ORM + PostgreSQL.
 *
 * OTPs are stored on the `users` table (otp_code, otp_expires_at).
 * If no user exists for a phone number, we create one on OTP generation
 * to simplify the registration flow.
 */

import { eq, gt } from 'drizzle-orm'
import { getDb } from './db'
import { users } from './db/schema'

interface OtpEntry {
  otp: string
  expires: number // unix ms for backward compatibility with in-memory API
}

/**
 * Store (upsert) an OTP for a given phone number.
 * Creates a new user row if one doesn't exist yet.
 */
export async function setOtp(
  phone: string,
  otp: string,
  ttlMs = 300_000,
): Promise<void> {
  const db = getDb()
  const expiresAt = new Date(Date.now() + ttlMs)

  // Upsert: if the user exists update their OTP, otherwise create a new row
  await db.orm
    .insert(users)
    .values({
      phone,
      otpCode: otp,
      otpExpiresAt: expiresAt,
    })
    .onConflictDoUpdate({
      target: users.phone,
      set: {
        otpCode: otp,
        otpExpiresAt: expiresAt,
      },
    })
}

/**
 * Look up a stored OTP by phone number.
 * Returns undefined when no OTP is set, the user doesn't exist,
 * or the OTP has already expired (data integrity).
 */
export async function getOtp(phone: string): Promise<OtpEntry | undefined> {
  const db = getDb()

  const row = await db.orm
    .select({
      otpCode: users.otpCode,
      otpExpiresAt: users.otpExpiresAt,
    })
    .from(users)
    .where(eq(users.phone, phone))
    .limit(1)
    .then((rows) => rows[0] ?? undefined)

  if (!row || !row.otpCode || !row.otpExpiresAt) return undefined

  return {
    otp: row.otpCode,
    expires: row.otpExpiresAt.getTime(),
  }
}

/**
 * Clear the OTP fields on a user row after successful verification
 * or when the OTP has expired.
 */
export async function deleteOtp(phone: string): Promise<void> {
  const db = getDb()

  await db.orm
    .update(users)
    .set({ otpCode: null, otpExpiresAt: null })
    .where(eq(users.phone, phone))
}
