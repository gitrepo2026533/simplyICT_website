import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

/* GTM's <noscript> fallback has to live in the HTML. The script itself is loaded
   from src/lib/gtm.js. Nothing is injected unless VITE_GTM_ID is a valid ID. */
const gtmNoscript = (id) => ({
  name: 'gtm-noscript',
  transformIndexHtml(html) {
    const valid = /^GTM-[A-Z0-9]{4,10}$/.test(id || '')
    const tag = valid
      ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`
      : ''
    return html.replace('<!--GTM_NOSCRIPT-->', tag)
  },
})

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), gtmNoscript(env.VITE_GTM_ID), ...(mode === 'single' ? [viteSingleFile()] : [])],
    build: mode === 'single' ? { outDir: 'dist-single' } : {},
  }
})
