import { clean, cleanMultiline } from './sanitize.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

const LIMITS = {
  name: 100,
  email: 254,
  phone: 30,
  company: 120,
  message: 5000,
  pageUrl: 500,
  service: 80,
};

/**
 * Validates and normalises an enquiry payload.
 * @returns {{ errors: Record<string,string>, data: object }}
 */
export function validateEnquiry(body = {}) {
  const errors = {};

  const name = clean(body.name);
  const email = clean(body.email).toLowerCase();
  const phone = clean(body.phone);
  const company = clean(body.company ?? body.companyName);
  const message = cleanMultiline(body.message);
  const pageUrl = clean(body.pageUrl);

  if (!name) {
    errors.name = 'Name is required.';
  } else if (name.length < 2) {
    errors.name = 'Please enter your full name.';
  } else if (name.length > LIMITS.name) {
    errors.name = `Name must be ${LIMITS.name} characters or fewer.`;
  }

  if (!email) {
    errors.email = 'Email is required.';
  } else if (email.length > LIMITS.email || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (phone) {
    if (phone.length > LIMITS.phone) {
      errors.phone = `Phone number must be ${LIMITS.phone} characters or fewer.`;
    } else if (!/^[\d\s()+.-]{6,}$/.test(phone)) {
      errors.phone = 'Please enter a valid phone number.';
    }
  }

  if (company.length > LIMITS.company) {
    errors.company = `Company name must be ${LIMITS.company} characters or fewer.`;
  }

  if (!message) {
    errors.message = 'Message is required.';
  // } else if (message.length < 10) {
  //   errors.message = 'Please tell us a little more about what you need.';
  } else if (message.length > LIMITS.message) {
    errors.message = `Message must be ${LIMITS.message} characters or fewer.`;
  }

  const rawServices = Array.isArray(body.services)
    ? body.services
    : [body.services ?? body.service ?? body.interest];

  const services = [];
  for (const raw of rawServices) {
    const value = clean(raw).slice(0, LIMITS.service);
    if (!value) continue;
    if (!services.includes(value)) services.push(value);
  }

  if (services.length === 0) {
    errors.services = 'Please select what you are looking for.';
  }

  return {
    errors,
    data: {
      name,
      email,
      phone,
      company,
      message,
      services,
      pageUrl: pageUrl.slice(0, LIMITS.pageUrl),
      honeypot: clean(body.website ?? body._honey),
    },
  };
}
