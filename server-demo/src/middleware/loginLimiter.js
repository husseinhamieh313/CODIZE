const HttpError = require('../utils/httpError')
const clientIp = require('../utils/clientIp')
// In-memory limiter: 5 password attempts per visitor per 15 minutes. The attempt is counted BEFORE the password is
// checked, so sending many guesses at the same moment doesn't get around it. A correct password clears the count.
const tries = new Map(), WINDOW = 15 * 60 * 1000, MAX = 5
const recent = ip => (tries.get(ip) || []).filter(t => Date.now() - t < WINDOW)
exports.check = (req, res, next) => {
  const ip = clientIp(req), list = recent(ip)
  if (list.length >= MAX) return next(new HttpError(429, 'Too many attempts. Try again in 15 minutes.'))
  tries.set(ip, [...list, Date.now()])
  if (list.length === MAX - 1) console.warn(`SECURITY: password attempts from ${ip} are now blocked for 15 minutes unless this one is correct`)
  next()
}
exports.reset = ip => tries.delete(ip)
setInterval(() => { for (const ip of tries.keys()) if (!recent(ip).length) tries.delete(ip) }, WINDOW).unref()
