const path = require('path')
const crypto = require('crypto')

// server-demo/.env.local, then server-demo/.env. Git ignores both.
const loadEnv = require('./loadEnv')
loadEnv('.env.local')
loadEnv('.env')

const e = process.env
// Values that were ever printed in this (public) repository or are trivially guessable. They are never accepted:
// anyone can read them on GitHub.
const PUBLIC_PASSWORDS = ['codize-demo-2026', 'changeme', 'change-me', 'password', 'admin', 'admin123', 'codize', '12345678', '123456789012']
const PUBLIC_SECRETS = ['long-random-string', 'any long random text', '<any long random text>', 'secret', 'changeme', 'change-me']
const MIN_PASSWORD = 12
const passwordProblem = pw => (PUBLIC_PASSWORDS.includes(String(pw).toLowerCase()) ? 'This password is public or too common. Choose another one.'
  : String(pw).length < MIN_PASSWORD ? `Password must be at least ${MIN_PASSWORD} characters` : String(pw).length > 200 ? 'Password is too long' : '')
const envPasswordOk = !!e.ADMIN_PASSWORD && !passwordProblem(e.ADMIN_PASSWORD)
const envSecretOk = !!e.SECRET && e.SECRET.length >= 16 && !PUBLIC_SECRETS.includes(e.SECRET.toLowerCase())
// DEMO_MODE=true: run with no database at all. Data lives in a JSON file (see demo/store.js).
const demoMode = ['true', '1', 'yes'].includes(String(e.DEMO_MODE || '').trim().toLowerCase())
const adminEmail = String(e.ADMIN_EMAIL || (demoMode ? 'demo@codize.local' : '')).trim().toLowerCase()
const config = {
  adminEmail, // the email typed at /admin. Compared on the server only, never sent to the browser
  demoMode,
  // Where demo-mode data is written. On Render's free tier this folder is wiped on restart/redeploy.
  demoDataDir: e.DEMO_DATA_DIR || path.join(__dirname, '..', '..', 'data'),
  // Browser origins allowed to call this API from another domain (e.g. a frontend on Vercel). Comma-separated;
  // "*" matches one subdomain label, e.g. https://*.vercel.app. Leave empty when the site is served by this
  // same server (no CORS headers are sent then).
  corsOrigins: (e.CORS_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean),
  port: Number(e.PORT) || 3000,
  mongo: { uri: e.MONGODB_URI || '', name: e.DB_NAME || 'codize' },
  // No (or a weak/public) ADMIN_PASSWORD: a random one is generated, and printed once in the server window only if
  // it is actually used. There is no default password.
  adminPassword: envPasswordOk ? e.ADMIN_PASSWORD : crypto.randomBytes(12).toString('base64url'),
  adminPasswordGenerated: !envPasswordOk,
  resetAdmin: e.RESET_ADMIN === 'true' && !e.VERCEL, // set by `npm run reset-admin`
  publicPasswords: PUBLIC_PASSWORDS,
  passwordProblem,
  secret: envSecretOk ? e.SECRET : crypto.randomBytes(32).toString('hex'),
  // How many reverse proxies sit in front of this server. 0 = visitors connect directly, so the X-Forwarded-For
  // header is ignored (otherwise a bot could fake a new IP on every request and bypass every limit).
  trustProxy: e.TRUST_PROXY !== undefined && e.TRUST_PROXY !== '' ? Number(e.TRUST_PROXY) || 0 : (e.VERCEL || e.RENDER || e.NODE_ENV === 'production') ? 1 : 0,
  // UPLOAD_DIR lets you point uploads at a persistent disk/volume on hosts that wipe the app folder on redeploy.
  uploadDir: e.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'),
  clientDist: path.join(__dirname, '..', '..', '..', 'client', 'dist'),
  // Email notifications for new contact-form messages. Optional — if SMTP_HOST is unset,
  // messages are still saved to the database, they just won't be emailed.
  mail: {
    host: e.SMTP_HOST || '',
    port: Number(e.SMTP_PORT) || 587,
    secure: e.SMTP_SECURE === 'true', // true for port 465, false for 587/25 (STARTTLS)
    user: e.SMTP_USER || '',
    pass: e.SMTP_PASS || '',
    // HTTPS email API (Resend). Use this on hosts that block outbound SMTP ports (Render's free tier does).
    resendKey: e.RESEND_API_KEY || '',
    from: e.MAIL_FROM || (e.RESEND_API_KEY ? 'Codize <onboarding@resend.dev>' : e.SMTP_USER) || '',
    to: e.MAIL_TO || e.SMTP_USER || '',
  },
  // Which request header holds the real visitor IP. Leave unset on a normal server (the app then
  // uses Express's own trust-proxy logic). On Render set CLIENT_IP_HEADER=true-client-ip: Render sits
  // behind Cloudflare, so req.ip would be a shared Cloudflare address and every visitor would share one
  // rate-limit bucket. Only set this when a proxy you control always sets the header — otherwise clients can fake it.
  clientIpHeader: (e.CLIENT_IP_HEADER || '').trim().toLowerCase(),
}
if (!/^[\w-]+$/.test(config.mongo.name)) throw new Error('DB_NAME may only contain letters, numbers, hyphens and underscores')
// Anything listed here keeps the API closed (it answers 503) instead of running in an unsafe or half-working way.
config.configProblems = []
if (!demoMode && !/^mongodb(\+srv)?:\/\//.test(config.mongo.uri)) config.configProblems.push('MONGODB_URI (the connection string from MongoDB Atlas)')
if (/<[^>]*>/.test(config.mongo.uri)) config.configProblems.push('MONGODB_URI still contains <...>: put the real password there')
if (!/^[^\s@]+@[^\s@]+$/.test(adminEmail)) config.configProblems.push('ADMIN_EMAIL (the email you will type at /admin)')
if (e.VERCEL) {
  if (demoMode) config.configProblems.push('DEMO_MODE cannot be used on Vercel')
  if (!envSecretOk) config.configProblems.push('SECRET (32+ random characters)')
  if (!envPasswordOk) config.configProblems.push('ADMIN_PASSWORD (12+ characters, not a common one)')
}
if (demoMode) console.warn('*** DEMO MODE: no database is used. Data is stored in a local JSON file and may be lost on restart/redeploy. ***')
if (e.ADMIN_PASSWORD && !envPasswordOk) console.warn('WARNING: ADMIN_PASSWORD is ignored: ' + passwordProblem(e.ADMIN_PASSWORD))
if (!envSecretOk) console.warn(`WARNING: SECRET is ${e.SECRET ? 'too short or a public example value, so it is ignored' : 'not set'} — admin logins will reset every time the server restarts`)
module.exports = config
