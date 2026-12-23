export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  // reCAPTCHA can be switched off by config (CAPTCHA_ENABLED=false) or by
  // leaving the secret unset; either way verification is skipped.
  const secret = (process.env.RECAPTCHA_SECRET_KEY || '').trim()
  if (process.env.CAPTCHA_ENABLED === 'false' || !secret) {
    return res.status(200).json({ success: true, bypassed: true })
  }

  const token = req.body && typeof req.body.token === 'string' ? req.body.token : ''
  if (!token) {
    return res.status(400).json({ error: 'Missing reCAPTCHA token' })
  }

  try {
    const verification = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }),
    })

    if (!verification.ok) {
      return res.status(502).json({ error: 'Could not verify reCAPTCHA' })
    }

    const result = await verification.json()
    return res.status(200).json({ success: result.success === true })
  } catch {
    return res.status(502).json({ error: 'Could not verify reCAPTCHA' })
  }
}
