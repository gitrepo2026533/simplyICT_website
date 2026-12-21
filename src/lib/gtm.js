/* Google Tag Manager loader.

   Loaded from a module (not an inline <script>) so the Content-Security-Policy
   can stay free of 'unsafe-inline' / script hashes. The container ID comes from
   VITE_GTM_ID; when it is unset (dev, previews) nothing is loaded. */

const GTM_ID = (import.meta.env.VITE_GTM_ID || '').trim()

// Container IDs look like GTM-XXXXXXX; reject anything else before it reaches a URL.
const VALID_ID = /^GTM-[A-Z0-9]{4,10}$/

export function initGtm() {
  if (!GTM_ID || !VALID_ID.test(GTM_ID) || typeof window === 'undefined') return
  if (document.getElementById('gtm-script')) return

  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })

  const script = document.createElement('script')
  script.id = 'gtm-script'
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`
  document.head.appendChild(script)
}

/* The site is a SPA, so GTM's built-in page view only fires on first load.
   Call this on every client-side route change. */
export function trackPageView(path, title) {
  if (!GTM_ID || typeof window === 'undefined') return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({
    event: 'page_view',
    page_path: path,
    page_title: title,
  })
}
