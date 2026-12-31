const fs = require('fs')
const path = require('path')
const express = require('express')
const helmet = require('helmet')
const { uploadDir, clientDist, corsOrigins, trustProxy } = require('./config/env')
const cors = require('./middleware/cors')
const { requireAdmin } = require('./middleware/auth')
const routes = require('./routes')
const ensureReady = require('./db/init')
const uploads = require('./services/upload.service')
const { notFound, errorHandler } = require('./middleware/errorHandler')

const app = express()
app.disable('x-powered-by')
// Behind a reverse proxy (nginx, Caddy, a cloud load balancer) in production, this makes
// req.ip reflect the real visitor's address (from X-Forwarded-For) instead of the proxy's own
// address — required for the rate limiters and login limiter to work correctly post-deploy.
// See trustProxy in config/env.js: it is 0 when visitors connect directly, so the header can't be faked.
app.set('trust proxy', trustProxy)
app.use(helmet({
  // Images are served from this API but shown on a page hosted elsewhere (Vercel) when CORS is configured;
  // helmet's default "same-origin" policy would make the browser refuse to display them.
  crossOriginResourcePolicy: { policy: corsOrigins.length ? 'cross-origin' : 'same-origin' },
  // Only this site's own scripts may run, so injected code can't steal an admin session. Styles and fonts also
  // come from Google Fonts. Keep in step with /vercel.json, which sets the same policy on Vercel.
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:', 'https:'], connectSrc: ["'self'", 'https:'],
      objectSrc: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"], frameAncestors: ["'none'"],
    },
  },
}))
app.use(cors) // must come before auth/body parsing so browser preflight (OPTIONS) requests are answered
// Connects to the database on the first request (on Vercel every new copy of the server starts this way). If that fails,
// visitors get a friendly 503 and the site retries by itself. /api/health always answers.
app.use(['/api', '/uploads'], (req, res, next) => {
  if (req.baseUrl === '/api' && req.path === '/health') return next()
  ensureReady().then(() => next(), () => res.status(503).json({ error: 'The site is starting up. Please try again in a few seconds.' }))
})
app.use('/api/admin', requireAdmin) // checked before any body is read, so strangers can't send large admin requests
app.use('/api/admin/upload', express.json({ limit: '8mb' })) // image uploads (base64) need a larger body limit
app.use('/api/admin', express.json({ limit: '1mb' }))
app.use(express.json({ limit: '32kb' })) // public forms are small
app.use('/api', routes)
app.use('/api', notFound)
// Uploaded images are stored in the database. Anything not found there falls through to the old on-disk folder.
app.get('/uploads/:name', async (req, res, next) => {
  try {
    const f = await uploads.find(req.params.name)
    if (!f) return next()
    res.set({ 'Content-Type': f.mime, 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable', 'X-Content-Type-Options': 'nosniff' })
    res.send(f.data)
  } catch (err) { next(err) }
})
app.use('/uploads', express.static(uploadDir, { maxAge: '7d' }))
app.use('/uploads', (req, res) => res.sendStatus(404)) // a missing image is a 404, not the single-page-app fallback below
if (!process.env.VERCEL && fs.existsSync(clientDist)) { // production: serve the built React app
  app.use(express.static(clientDist))
  app.use('/admin', (req, res, next) => { res.set('X-Robots-Tag', 'noindex, nofollow'); next() }) // keep the login page out of Google
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')))
}
app.use(errorHandler)
module.exports = app
