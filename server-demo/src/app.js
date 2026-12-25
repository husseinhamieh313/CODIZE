const fs = require('fs')
const path = require('path')
const express = require('express')
const helmet = require('helmet')
const { uploadDir, clientDist, corsOrigins } = require('./config/env')
const cors = require('./middleware/cors')
const auth = require('./middleware/auth')
const routes = require('./routes')
const uploads = require('./services/upload.service')
const { notFound, errorHandler } = require('./middleware/errorHandler')

const app = express()
app.disable('x-powered-by')
// Behind a reverse proxy (nginx, Caddy, a cloud load balancer) in production, this makes
// req.ip reflect the real visitor's address (from X-Forwarded-For) instead of the proxy's own
// address — required for the rate limiters and login limiter to work correctly post-deploy.
app.set('trust proxy', 1)
app.use(helmet({
  // Images are served from this API but shown on a page hosted elsewhere (Vercel) when CORS is configured;
  // helmet's default "same-origin" policy would make the browser refuse to display them.
  crossOriginResourcePolicy: { policy: corsOrigins.length ? 'cross-origin' : 'same-origin' },
  // The admin dashboard and public site load fonts/scripts inline and from Google Fonts;
  // a strict default CSP would break them, so it's left off here. Everything else helmet
  // sets by default (X-Content-Type-Options, X-Frame-Options, etc.) still applies.
  contentSecurityPolicy: false,
}))
app.use(cors) // must come before auth/body parsing so browser preflight (OPTIONS) requests are answered
app.use('/api/admin/upload', auth, express.json({ limit: '8mb' })) // image uploads (base64) need a larger body limit
app.use(express.json({ limit: '1mb' }))
// While the database is still starting (e.g. a paused Azure database waking up), answer API calls with
// a friendly 503 instead of letting them fail; the site retries automatically. /api/health always answers.
app.use('/api', (req, res, next) => (req.path === '/health' || app.locals.dbReady ? next() : res.status(503).json({ error: 'The site is starting up. Please try again in a few seconds.' })))
app.use('/api', routes)
app.use('/api', notFound)
// Uploaded images are stored in the database. Anything not found there falls through to the old on-disk folder.
app.get('/uploads/:name', async (req, res, next) => {
  try {
    if (!app.locals.dbReady) return next()
    const f = await uploads.find(req.params.name)
    if (!f) return next()
    res.set({ 'Content-Type': f.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' })
    res.send(f.data)
  } catch (err) { next(err) }
})
app.use('/uploads', express.static(uploadDir, { maxAge: '7d' }))
app.use('/uploads', (req, res) => res.sendStatus(404)) // a missing image is a 404, not the single-page-app fallback below
if (fs.existsSync(clientDist)) { // production: serve the built React app
  app.use(express.static(clientDist))
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')))
}
app.use(errorHandler)
module.exports = app
