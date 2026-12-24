
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import enquiryHandler from './api/enquiry.js'

// Reads active SMTP/mail settings from public/api/mail-config.php so credentials
// live in one place for both local `npm run dev` and Apache `dist/` builds.
function loadPhpMailConfig() {
  const filePath = path.resolve(process.cwd(), 'public/api/mail-config.php')
  if (!fs.existsSync(filePath)) return {}

  const raw = fs.readFileSync(filePath, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

  const map = {
    smtp_host: 'SMTP_HOST',
    smtp_port: 'SMTP_PORT',
    smtp_user: 'SMTP_USER',
    smtp_pass: 'SMTP_PASS',
    mail_from: 'MAIL_FROM',
    mail_to: 'MAIL_TO',
    mail_from_name: 'MAIL_FROM_NAME',
    mail_subject_prefix: 'MAIL_SUBJECT_PREFIX',
    brand_name: 'BRAND_NAME',
    recaptcha_enabled: 'CAPTCHA_ENABLED',
    recaptcha_site_key: 'RECAPTCHA_SITE_KEY',
    recaptcha_project_id: 'RECAPTCHA_PROJECT_ID',
    recaptcha_api_key: 'RECAPTCHA_API_KEY',
    recaptcha_min_score: 'RECAPTCHA_MIN_SCORE',
  }

  const out = {}
  for (const [phpKey, envKey] of Object.entries(map)) {
    const match = raw.match(new RegExp(`['"]${phpKey}['"]\\s*=>\\s*(?:['"]([^'"]*)['"]|(true|false|\\d+(?:\\.\\d+)?))`))
    if (match) out[envKey] = match[1] ?? match[2]
  }
  return out
}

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

  // Make SMTP variables from mail-config.php (single source of truth) available to local API
  Object.assign(process.env, env, loadPhpMailConfig())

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
