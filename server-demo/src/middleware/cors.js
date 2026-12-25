const { corsOrigins } = require('../config/env')

// Allowed origins come from CORS_ORIGIN. An entry may contain "*", which matches exactly one subdomain
// label (letters, digits, hyphens), e.g. "https://*.vercel.app" — handy for Vercel preview URLs.
const escape = s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
const matchers = corsOrigins.map(o => (o === '*' ? () => true : (re => origin => re.test(origin))(new RegExp('^' + o.split('*').map(escape).join('[a-z0-9-]+') + '$', 'i'))))
const allowed = origin => matchers.some(m => m(origin))

/** Minimal CORS (no extra dependency). Auth uses an Authorization header, not cookies, so credentials are never allowed.
    With CORS_ORIGIN unset this does nothing at all, so same-origin deployments behave exactly as before. */
module.exports = (req, res, next) => {
  const origin = req.headers.origin
  if (!origin || !corsOrigins.length) return next()
  if (!allowed(origin)) return req.method === 'OPTIONS' ? res.sendStatus(403) : next()
  res.set({ 'Access-Control-Allow-Origin': origin, Vary: 'Origin' })
  if (req.method !== 'OPTIONS') return next()
  res.set({
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] || 'Content-Type, Authorization',
    'Access-Control-Max-Age': '600',
  })
  res.sendStatus(204)
}
