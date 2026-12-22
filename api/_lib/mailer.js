import nodemailer from 'nodemailer';
import { headerSafe } from './sanitize.js';
import { buildHtml, buildSubject, buildText } from './enquiryEmail.js';

function envStr(name, fallback = '') {
  const value = process.env[name];
  return value === undefined || value.trim() === '' ? fallback : value.trim();
}

function envList(name) {
  return envStr(name)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getMailConfig() {
  const smtpPort = Number(envStr('SMTP_PORT', '587')) || 587;
  const user = envStr('SMTP_USER');
  const pass = envStr('SMTP_PASS').replace(/\s+/g, '');
  const to = envList('MAIL_TO');

  if (!user || !pass) {
    throw new Error('Missing SMTP_USER or SMTP_PASS environment variable.');
  }
  if (to.length === 0) {
    throw new Error('MAIL_TO must contain at least one recipient address.');
  }

  return {
    smtp: {
      host: envStr('SMTP_HOST', 'smtp.gmail.com'),
      port: smtpPort,
      secure: smtpPort === 465,
      user,
      pass,
    },
    mail: {
      to,
      cc: envList('MAIL_CC'),
      bcc: envList('MAIL_BCC'),
      from: envStr('MAIL_FROM', user),
      fromName: envStr('MAIL_FROM_NAME', 'SimplyICT Website'),
      subjectPrefix: envStr('MAIL_SUBJECT_PREFIX', 'New enquiry'),
      brandName: envStr('BRAND_NAME', 'SimplyICT'),
    },
  };
}

function formatAddress(name, address) {
  const safeAddress = headerSafe(address);
  const safeName = headerSafe(name);
  return safeName ? `"${safeName}" <${safeAddress}>` : safeAddress;
}

export async function sendEnquiryMail(enquiry, meta) {
  const { smtp, mail } = getMailConfig();

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    requireTLS: !smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
    tls: { minVersion: 'TLSv1.2' },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  return transporter.sendMail({
    from: formatAddress(mail.fromName, mail.from),
    to: mail.to,
    cc: mail.cc.length ? mail.cc : undefined,
    bcc: mail.bcc.length ? mail.bcc : undefined,
    replyTo: formatAddress(enquiry.name, enquiry.email),
    sender: mail.from,
    subject: headerSafe(buildSubject(enquiry, mail)),
    text: buildText(enquiry, meta, mail),
    html: buildHtml(enquiry, meta, mail),
    headers: {
      'X-Enquiry-Source': mail.brandName,
      'X-Entity-Ref-ID': meta.reference,
    },
  });
}
