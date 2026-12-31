const crypto = require('crypto')
const store = require('../db')
const clientIp = require('../utils/clientIp')
const { sign, safeEqual } = require('../utils/security')

// Bot protection for the public forms (contact, testimonials), on top of the per-visitor rate limit:
//   1. Signed form token: the browser must ask for one first, wait a moment like a person does, and use it once.
//   2. Honeypot: a field people never see. Anything typed in it means a script filled the form.
//   3. Link spam: messages stuffed with links are refused.
const MIN_AGE = 2500, MAX_AGE = 2 * 3600 * 1000, MAX_LINKS = 5

exports.issue = (req, res) => {
  const body = `${Date.now()}.${crypto.randomBytes(12).toString('hex')}`
  res.set('Cache-Control', 'no-store').json({ token: `${body}.${sign('form:' + body)}`, wait: MIN_AGE })
}
/** Wraps a form handler: checks the visitor first, and gives the token back if the form had a mistake to correct. */
exports.protect = handler => async (req, res) => {
  const b = req.body || {}
  const refuse = (status, error, code) => { console.warn(`BOT CHECK: ${req.path} refused for ${clientIp(req)} (${code})`); res.status(status).json({ error, code }) }
  if (b.hp_field) return refuse(400, 'Your message could not be verified. Please email us instead.', 'honeypot')
  const [ts, nonce, sig] = String(b.formToken || '').split('.')
  const age = Date.now() - Number(ts)
  if (!nonce || !sig || !safeEqual(sig, sign(`form:${ts}.${nonce}`)) || !(age <= MAX_AGE)) return refuse(403, 'The form expired. Please send it again.', 'form_token')
  if (age < MIN_AGE) return refuse(403, 'That was very fast. Please wait a few seconds and send again.', 'form_token')
  if ((`${b.message || ''} ${b.quote || ''}`.match(/https?:\/\/|www\./gi) || []).length > MAX_LINKS) return refuse(400, `Please include no more than ${MAX_LINKS} links.`, 'links')
  const key = 'token:' + nonce
  if (!(await store.useOnce(key, MAX_AGE))) return refuse(403, 'The form expired. Please send it again.', 'form_token')
  try { return await handler(req, res) } catch (err) { await store.clear(key); throw err }
}
