import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import enquiryHandler from './api/enquiry.js'

function localApiPlugin() {
  return {
    name: 'local-api-enquiry',
    configureServer(server) {
      server.middlewares.use('/api/enquiry', async (req, res, next) => {
        if (req.url && req.url !== '/' && req.url !== '') return next()

        // Parse JSON body for the Vercel-style (req, res) handler
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const raw = Buffer.concat(chunks).toString('utf8')
        try {
          req.body = raw ? JSON.parse(raw) : {}
        } catch {
          req.body = {}
        }

        // Shim res.status() and res.json() expected by Vercel serverless handlers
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

export default defineConfig(({ mode }) => {
  // Load all .env vars (including non-VITE_ SMTP_* vars) into process.env for local dev API
  const env = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, env)

  return {
    plugins: [react(), localApiPlugin(), ...(mode === 'single' ? [viteSingleFile()] : [])],
    server: {
      host: '127.0.0.1',
    },
    build: mode === 'single' ? { outDir: 'dist-single' } : {},
  }
})
