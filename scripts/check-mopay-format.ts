// Quick test to check MoPay verify session response format
const MOPAY_API_KEY = process.env.MOPAY_API_KEY
const sessionId = process.argv[2] || 'MOP_mqoyoacp_DEBUG_1782117378406'

async function main() {
  // Create a session first
  const createRes = await fetch('https://mopay.co.ls/api/external/payment', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${MOPAY_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: '10.00',
      reference: 'TESTFMT_' + Date.now(),
      redirectUrl: 'http://localhost:3000/api/payments/mopay/callback',
      description: 'Format check',
    }),
  })
  const created = await createRes.json()
  console.log('=== Created Session ===')
  console.log(JSON.stringify(created, null, 2))

  // Now verify it
  const verifyRes = await fetch(`https://mopay.co.ls/api/external/session/v1/${created.sessionId}`, {
    headers: {
      Authorization: `Bearer ${MOPAY_API_KEY}`,
      Accept: 'application/json',
    },
  })
  const verified = await verifyRes.json()
  console.log('\n=== Verified Session ===')
  console.log(JSON.stringify(verified, null, 2))

  // Check the session details key names
  if (verified.success && verified.session) {
    const s = verified.session
    console.log('\n=== Available Fields ===')
    for (const key of Object.keys(s)) {
      console.log(`  ${key}: ${typeof s[key]} = ${JSON.stringify(s[key])}`)
    }
  }
}

main().catch(console.error)
