/**
 * Africa's Talking SMS — send OTP via AT sandbox/production.
 *
 * Sandbox base: https://api.sandbox.africastalking.com
 * Production:   https://api.africastalking.com
 *
 * ponytail: fetch is stdlib. No SDK needed for one API call.
 */

const AT_API_KEY = process.env.AT_API_KEY || ''
const AT_USERNAME = process.env.AT_USERNAME || ''
const AT_BASE = process.env.AT_BASE_URL || 'https://api.sandbox.africastalking.com'

export async function sendOtpSms(phone: string, otp: string): Promise<boolean> {
  if (!AT_API_KEY || !AT_USERNAME) {
    console.warn('[SMS] AT credentials missing — skipping send')
    return false
  }

  try {
    const body = new URLSearchParams({
      username: AT_USERNAME,
      to: phone,
      message: `Your Connected Spaces OTP is: ${otp}`,
    })

    const res = await fetch(`${AT_BASE}/version1/messaging`, {
      method: 'POST',
      headers: {
        apiKey: AT_API_KEY,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: body.toString(),
    })

    const data = await res.json() as any
    if (data.SMSMessageData?.Recipients?.length > 0) {
      const status = data.SMSMessageData.Recipients[0].status
      if (status === 'Success') return true
      console.error('[SMS] Send failed:', data.SMSMessageData.Recipients[0])
      return false
    }
    console.error('[SMS] Unexpected response:', data)
    return false
  } catch (err) {
    console.error('[SMS] Network error:', err)
    return false
  }
}
