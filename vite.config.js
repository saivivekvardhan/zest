import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
// preview server: serve each prerendered page, 404.html for unknown paths
const fallback = () => ({
  name: 'prerender-fallback',
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      const p = req.url.split('?')[0]
      if (path.extname(p)) return next()
      const dir = path.join('dist', p)
      const f = path.join(dir, 'index.html')
      if (fs.existsSync(f)) { res.setHeader('Content-Type', 'text/html'); return res.end(fs.readFileSync(f)) }
      res.statusCode = 404; res.setHeader('Content-Type', 'text/html'); res.end(fs.readFileSync('dist/404.html'))
    })
  },
})
export default defineConfig({ plugins: [react(), fallback()] })
