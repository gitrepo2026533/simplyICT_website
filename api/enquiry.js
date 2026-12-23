import { randomUUID } from 'node:crypto';
import { validateEnquiry } from './_lib/validateEnquiry.js';
import { sendEnquiryMail } from './_lib/mailer.js';

const SUCCESS_MESSAGE =
  'Thanks for getting in touch. Your enquiry has been sent and we will reply within one business day.';

async function verifyEnterpriseCaptcha(token, req) {
  if (process.env.CAPTCHA_ENABLED === 'false') return true;
  const host = String(req.headers?.host || '').split(':')[0];
  if (process.env.VERCEL !== '1' && ['localhost', '127.0.0.1', '::1', '[::1]'].includes(host)) {
    return true;
  }
  const projectId = (process.env.RECAPTCHA_PROJECT_ID || '').trim();
  const apiKey = (process.env.RECAPTCHA_API_KEY || '').trim();
  const siteKey = (process.env.RECAPTCHA_SITE_KEY || process.env.VITE_RECAPTCHA_SITE_KEY || '').trim();
  const minScore = Number(process.env.RECAPTCHA_MIN_SCORE || '0.5') || 0.5;

  if (!projectId || !apiKey || !siteKey) return true;
  if (!token) return false;

  const url = `https://recaptchaenterprise.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/assessments?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      event: { token, siteKey, expectedAction: 'CONTACT_ENQUIRY' },
    }),
  });

  if (!res.ok) return false;
  const result = await res.json();
  const valid = result?.tokenProperties?.valid === true;
  const action = result?.tokenProperties?.action;
  const score = Number(result?.riskAnalysis?.score ?? 0);
  return valid && action === 'CONTACT_ENQUIRY' && score >= minScore;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const { errors, data } = validateEnquiry(req.body || {});
  if (Object.keys(errors).length > 0) {
    return res.status(422).json({
      ok: false,
      // message: 'Please correct the highlighted fields before submitting.',
      message: Object.values(errors).join(' '),
      errors,
    });
  }

  if (data.honeypot) {
    return res.status(200).json({ ok: true, message: SUCCESS_MESSAGE });
  }

  const token = typeof req.body?.recaptchaToken === 'string' ? req.body.recaptchaToken.trim() : '';
  const captchaOk = await verifyEnterpriseCaptcha(token, req).catch(() => false);
  if (!captchaOk) {
    return res.status(400).json({
      ok: false,
      message: 'Google reCAPTCHA verification failed. Please try again.',
    });
  }

  const meta = {
    receivedAt: new Date(),
    reference: randomUUID(),
  };

  try {
    await sendEnquiryMail(data, meta);
    return res.status(200).json({
      ok: true,
      message: SUCCESS_MESSAGE,
      reference: meta.reference,
    });
  } catch (error) {
    console.error('[api/enquiry] send failed:', error.message);
    return res.status(502).json({
      ok: false,
      message:
        'We could not send your enquiry right now. Please try again in a moment, or email us directly.',
    });
  }
}
