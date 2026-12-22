
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import enquiryHandler from './api/enquiry.js'

// Local API plugin for handling enquiries during development
function localApiPlugin() {
  return {
    name: 'local-api-enquiry',
    configureServer(server) {
      // Node API route (commented out in favor of /api/enquiry.php for Apache builds):
      // server.middlewares.use('/api/enquiry', async (req, res, next) => { ... })
      server.middlewares.use('/api/enquiry.php', async (req, res, next) => {
        if (req.url && req.url !== '/' && req.url !== '') return next()

        // Parse JSON request body
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)

        const raw = Buffer.concat(chunks).toString('utf8')

        try {
          req.body = raw ? JSON.parse(raw) : {}
        } catch {
          req.body = {}
        }

        // Vercel-style response compatibility
        res.status = (code) => {
          res.statusCode = code
          return res
        }

        res.json = (payload) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(payload))
          return res
        }

        return enquiryHandler(req, res)
      })
    },
  }
}

// Google Tag Manager noscript fallback
function gtmNoscript(id) {
  return {
    name: 'gtm-noscript',
    transformIndexHtml(html) {
      const valid = /^GTM-[A-Z0-9]{4,10}$/.test(id || '')

      const tag = valid
        ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`
        : ''

      return html.replace('<!--GTM_NOSCRIPT-->', tag)
    },
  }
}

export default defineConfig(({ mode }) => {
  // Load all environment variables, including SMTP_* and VITE_GTM_ID
  const env = loadEnv(mode, process.cwd(), '')

  // Make SMTP variables available to the local API handler
  Object.assign(process.env, env)

  return {
    plugins: [
      react(),
      localApiPlugin(),
      gtmNoscript(env.VITE_GTM_ID),
      ...(mode === 'single' ? [viteSingleFile()] : []),
    ],

    server: {
      host: '127.0.0.1',
    },

    build: mode === 'single' ? { outDir: 'dist-single' } : {},
  }
})
