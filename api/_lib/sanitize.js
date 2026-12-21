/**
 * Collapse whitespace and trim. Everything that reaches the email body or an
 * email header goes through here first.
 */
export function clean(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

/** Trim, but keep the line breaks a textarea produced. */
export function cleanMultiline(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Strip CR/LF and other control characters from any value that will be placed
 * in a mail header.
 */
export function headerSafe(value) {
  return clean(value).replace(/[\r\n\u0000-\u001f\u007f]/g, '');
}

/** Escape text before it is interpolated into the HTML email body. */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** escapeHtml, with newlines turned into <br> for the message body. */
export function escapeHtmlMultiline(value) {
  return escapeHtml(value).replace(/\n/g, '<br>');
}
