import { randomUUID } from 'node:crypto';
import { validateEnquiry } from './_lib/validateEnquiry.js';
import { sendEnquiryMail } from './_lib/mailer.js';

const SUCCESS_MESSAGE =
  'Thanks for getting in touch. Your enquiry has been sent and we will reply within one business day.';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const { errors, data } = validateEnquiry(req.body || {});
  if (Object.keys(errors).length > 0) {
    return res.status(422).json({
      ok: false,
      message: 'Please correct the highlighted fields before submitting.',
      errors,
    });
  }

  if (data.honeypot) {
    return res.status(200).json({ ok: true, message: SUCCESS_MESSAGE });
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
