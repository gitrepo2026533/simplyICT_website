import { escapeHtml, escapeHtmlMultiline } from './sanitize.js';

const DASH = '\u2014';

function formatTimestamp(date) {
  return new Intl.DateTimeFormat('en-AU', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Australia/Brisbane',
  }).format(date);
}

export function buildSubject(enquiry, mailConfig) {
  const selected = enquiry.services.filter((s) => s !== '-');
  return selected.length
    ? `${mailConfig.subjectPrefix}: ${selected.join(', ')} ${DASH} ${enquiry.name}`
    : `${mailConfig.subjectPrefix} ${DASH} ${enquiry.name}`;
}

function rows(enquiry, meta) {
  const entries = [
    ['Name', enquiry.name],
    ['Email', enquiry.email],
    ['Phone', enquiry.phone],
    ['Company', enquiry.company],
    ['Looking for', enquiry.services.join(', ')],
    ['Submitted', formatTimestamp(meta.receivedAt)],
    ['Page', enquiry.pageUrl],
  ];
  return entries.filter(([, value]) => Boolean(value));
}

export function buildText(enquiry, meta, mailConfig) {
  const lines = rows(enquiry, meta).map(([label, value]) => `${label}: ${value}`);
  return [
    `New enquiry from the ${mailConfig.brandName} website`,
    '',
    ...lines,
    '',
    'Message',
    '-------',
    enquiry.message,
    '',
    `Delivered by the ${mailConfig.brandName} enquiry API.`,
  ].join('\n');
}

export function buildHtml(enquiry, meta, mailConfig) {
  const detailRows = rows(enquiry, meta)
    .map(
      ([label, value]) => `
            <tr>
              <td style="padding:10px 16px;border-bottom:1px solid #e3e8f0;color:#5b6678;font-size:13px;white-space:nowrap;vertical-align:top;">${escapeHtml(
                label
              )}</td>
              <td style="padding:10px 16px;border-bottom:1px solid #e3e8f0;color:#0b1220;font-size:14px;font-weight:500;word-break:break-word;">${
                label === 'Email'
                  ? `<a href="mailto:${escapeHtml(
                      value
                    )}" style="color:#3B82F6;text-decoration:none;">${escapeHtml(value)}</a>`
                  : escapeHtml(value)
              }</td>
            </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${escapeHtml(buildSubject(enquiry, mailConfig))}</title>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  </head>
  <body style="margin:0;padding:24px 12px;background:#f5f7fb;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e3e8f0;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(11,18,32,0.08);">
      <tr>
        <td style="height:4px;background:#3B82F6;background-image:linear-gradient(120deg,#3b82f6 0%,#22d3ee 100%);font-size:0;line-height:0;">&nbsp;</td>
      </tr>
      <tr>
        <td style="padding:24px 24px 18px;background:#07101f;">
          <p style="margin:0;color:#22D3EE;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;">${escapeHtml(
            mailConfig.brandName
          )} website</p>
          <h1 style="margin:6px 0 0;color:#ffffff;font-size:20px;font-weight:600;">New enquiry from ${escapeHtml(
            enquiry.name
          )}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:8px 8px 0;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
            ${detailRows}
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:20px 24px 8px;">
          <p style="margin:0 0 8px;color:#5b6678;font-size:13px;">Message</p>
          <div style="padding:16px;background:#f5f7fb;border:1px solid #e3e8f0;border-radius:8px;color:#0b1220;font-size:14px;line-height:1.6;white-space:normal;">${escapeHtmlMultiline(
            enquiry.message
          )}</div>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 24px 24px;">
          <a href="mailto:${escapeHtml(enquiry.email)}?subject=${encodeURIComponent(
    `Re: your enquiry to ${mailConfig.brandName}`
  )}" style="display:inline-block;padding:10px 20px;background:#3B82F6;color:#ffffff;border-radius:8px;font-size:14px;font-weight:600;text-decoration:none;">Reply to ${escapeHtml(
    enquiry.name
  )}</a>
          <p style="margin:14px 0 0;color:#5b6678;font-size:12px;line-height:1.5;">
            Delivered by the ${escapeHtml(mailConfig.brandName)} enquiry.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
