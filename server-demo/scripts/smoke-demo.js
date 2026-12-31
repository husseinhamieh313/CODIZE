/* End-to-end smoke test for DEMO_MODE. Boots the real server as a child process (no database, temp data folder),
   calls the real HTTP API, restarts it to prove persistence, and checks the real (MongoDB) mode is still wired up.
   Run:  npm run test:demo      (from the project root or from server/) */
const { spawn } = require('child_process')
const net = require('net')
const fs = require('fs')
const os = require('os')
const path = require('path')

const SERVER = path.join(__dirname, '..', 'src', 'index.js')
const EMAIL = 'boss@example.com', PASS = 'demo-test-password', TOKEN_SECRET = 'smoke-test-secret'
let failures = 0, total = 0
const check = (name, ok, extra = '') => { total++; if (!ok) failures++; console.log(`${ok ? '  PASS' : '  FAIL'}  ${name}${!ok && extra ? '  -> ' + extra : ''}`) }
const freePort = () => new Promise(res => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)) }) })
const sleep = ms => new Promise(r => setTimeout(r, ms))

async function start(env = {}) {
  const port = await freePort()
  const proc = spawn(process.execPath, [SERVER], { env: { PATH: process.env.PATH, PORT: String(port), SECRET: TOKEN_SECRET, ADMIN_EMAIL: EMAIL, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  let logs = ''
  proc.stdout.on('data', d => (logs += d)); proc.stderr.on('data', d => (logs += d))
  const exited = new Promise(r => proc.on('exit', code => r(code)))
  const base = `http://127.0.0.1:${port}`
  return { proc, base, exited, logs: () => logs, stop: async () => { proc.kill('SIGTERM'); await Promise.race([exited, sleep(3000)]) } }
}
async function waitReady(s) {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(s.base + '/api/content'); if (r.status === 200) return true } catch { /* not up yet */ }
    await sleep(150)
  }
  return false
}
const j = (s, p, o = {}, token) => fetch(s.base + p, { ...o, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}), ...(o.headers || {}) }, body: o.body && typeof o.body !== 'string' ? JSON.stringify(o.body) : o.body })
const tokens = async (s, n) => { const l = []; for (let i = 0; i < n; i++) l.push((await (await j(s, '/api/form-token')).json()).token); await sleep(2700); return l }
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='

;(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codize-demo-'))
  const demoEnv = { DEMO_MODE: 'true', DEMO_DATA_DIR: dir, ADMIN_PASSWORD: PASS, CORS_ORIGIN: 'https://my-site.vercel.app,https://*.vercel.app', CLIENT_IP_HEADER: 'true-client-ip' }

  console.log('\n[1] Boot in DEMO_MODE with no database configured')
  let s = await start(demoEnv)
  check('server starts and answers API calls', await waitReady(s), s.logs())
  check('no SQL connection is attempted', !/Database connection failed|ECONNREFUSED|ESOCKET|Startup failed/.test(s.logs()), s.logs())
  check('startup banner mentions demo mode', /DEMO MODE/.test(s.logs()))
  const health = await (await j(s, '/api/health')).json()
  check('GET /api/health -> { ok:true, demo:true }', health.ok === true && health.demo === true, JSON.stringify(health))

  console.log('\n[2] Public content (from seed.json)')
  const content = await (await j(s, '/api/content')).json()
  const keys = ['site', 'seo', 'hero', 'nav', 'sections', 'pillars', 'stats', 'services', 'why', 'tech', 'process', 'projects', 'testimonials', 'faq']
  check('GET /api/content returns every content section', keys.every(k => k in content), Object.keys(content).join(','))
  check('private admin record is never exposed', !Object.keys(content).some(k => k.startsWith('_')))
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'db', 'seed.json'), 'utf8'))
  check('content matches seed.json', JSON.stringify(content.hero) === JSON.stringify(seed.hero))

  console.log('\n[3] Authentication')
  check('admin route without a token -> 401', (await j(s, '/api/admin/messages')).status === 401)
  check('admin route with a forged token -> 401', (await j(s, '/api/admin/messages', {}, '9999999999999.deadbeef')).status === 401)
  check('wrong password -> 401', (await j(s, '/api/login', { method: 'POST', body: { email: EMAIL, password: 'nope' } })).status === 401)
  const login = await j(s, '/api/login', { method: 'POST', body: { email: EMAIL, password: PASS } })
  const { token } = await login.json()
  check('correct password -> 200 + token', login.status === 200 && typeof token === 'string' && token.includes('.'))

  console.log('\n[4] Admin content editing')
  const newHero = { ...content.hero, eyebrow: 'Edited in demo mode' }
  check('PUT /api/admin/content/hero -> 200', (await j(s, '/api/admin/content/hero', { method: 'PUT', body: newHero }, token)).status === 200)
  check('edit is visible on GET /api/content', (await (await j(s, '/api/content')).json()).hero.eyebrow === 'Edited in demo mode')
  check('unknown section -> 400', (await j(s, '/api/admin/content/nonsense', { method: 'PUT', body: {} }, token)).status === 400)
  check('cannot overwrite the private admin record -> 400', (await j(s, '/api/admin/content/_admin', { method: 'PUT', body: {} }, token)).status === 400)
  check('edit requires a token -> 401', (await j(s, '/api/admin/content/hero', { method: 'PUT', body: newHero })).status === 401)

  console.log('\n[5] Contact form + messages')
  const ft = await tokens(s, 5)
  check('invalid contact form -> 400', (await j(s, '/api/contact', { method: 'POST', body: { name: 'A', formToken: ft[0] } })).status === 400)
  const sent = await j(s, '/api/contact', { method: 'POST', body: { formToken: ft[1], name: 'Ann', email: 'ann@example.com', phone: '123', company: 'Co', type: 'Website', message: 'Hello from the smoke test' } })
  check('valid contact form -> 201', sent.status === 201)
  let msgs = await (await j(s, '/api/admin/messages', {}, token)).json()
  check('message appears in admin list with phone', msgs.length === 1 && msgs[0].phone === '123' && msgs[0].name === 'Ann' && !!msgs[0].id && !!msgs[0].date, JSON.stringify(msgs))
  check('DELETE message -> 200', (await j(s, `/api/admin/messages/${msgs[0].id}`, { method: 'DELETE' }, token)).status === 200)
  check('message is gone', (await (await j(s, '/api/admin/messages', {}, token)).json()).length === 0)

  console.log('\n[6] Testimonials (submit -> review -> approve / dismiss)')
  check('invalid testimonial -> 400', (await j(s, '/api/testimonials', { method: 'POST', body: { name: 'x', formToken: ft[2] } })).status === 400)
  check('submit testimonial #1 -> 201', (await j(s, '/api/testimonials', { method: 'POST', body: { formToken: ft[3], quote: 'Great work', name: 'Bob', position: 'CTO', company: 'Acme' } })).status === 201)
  check('submit testimonial #2 -> 201', (await j(s, '/api/testimonials', { method: 'POST', body: { formToken: ft[4], quote: 'Spam', name: 'Mallory' } })).status === 201)
  let subs = await (await j(s, '/api/admin/testimonial-submissions', {}, token)).json()
  check('both appear in the review queue (newest first)', subs.length === 2 && subs[0].name === 'Mallory', JSON.stringify(subs))
  const before = (await (await j(s, '/api/content')).json()).testimonials.length
  const bob = subs.find(x => x.name === 'Bob')
  check('approve -> 200', (await j(s, `/api/admin/testimonial-submissions/${bob.id}/approve`, { method: 'POST' }, token)).status === 200)
  const after = (await (await j(s, '/api/content')).json()).testimonials
  check('approved testimonial is now public', after.length === before + 1 && after[after.length - 1].name === 'Bob')
  const mallory = subs.find(x => x.name === 'Mallory')
  check('dismiss -> 200', (await j(s, `/api/admin/testimonial-submissions/${mallory.id}`, { method: 'DELETE' }, token)).status === 200)
  check('queue is empty', (await (await j(s, '/api/admin/testimonial-submissions', {}, token)).json()).length === 0)
  check('approving a missing submission -> 404', (await j(s, '/api/admin/testimonial-submissions/9999/approve', { method: 'POST' }, token)).status === 404)

  console.log('\n[7] Image upload')
  check('non-image upload -> 400', (await j(s, '/api/admin/upload', { method: 'POST', body: { data: 'data:text/plain;base64,aGk=' } }, token)).status === 400)
  const up = await j(s, '/api/admin/upload', { method: 'POST', body: { data: PNG } }, token)
  const { url } = await up.json()
  check('upload -> 200 with /uploads/<id>.png', up.status === 200 && /^\/uploads\/[a-f0-9]{16}\.png$/.test(url), url)
  const img = await fetch(s.base + url)
  check('uploaded image is served with the right type', img.status === 200 && img.headers.get('content-type') === 'image/png' && (await img.arrayBuffer()).byteLength > 20)
  check('unknown image -> 404', (await fetch(s.base + '/uploads/0000000000000000.png')).status === 404)
  check('upload requires a token -> 401', (await j(s, '/api/admin/upload', { method: 'POST', body: { data: PNG } })).status === 401)

  console.log('\n[8] Change password')
  check('wrong current password -> 403', (await j(s, '/api/admin/password', { method: 'POST', body: { current: 'x', next: 'newpassword1' } }, token)).status === 403)
  check('too-short new password -> 400', (await j(s, '/api/admin/password', { method: 'POST', body: { current: PASS, next: 'short' } }, token)).status === 400)
  check('change password -> 200', (await j(s, '/api/admin/password', { method: 'POST', body: { current: PASS, next: 'newpassword1' } }, token)).status === 200)
  check('the session from before the change is ended', (await j(s, '/api/admin/messages', {}, token)).status === 401)
  check('old password no longer works', (await j(s, '/api/login', { method: 'POST', body: { email: EMAIL, password: PASS } })).status === 401)
  check('new password works', (await j(s, '/api/login', { method: 'POST', body: { email: EMAIL, password: 'newpassword1' } })).status === 200)

  console.log('\n[9] CORS (frontend on Vercel, API on Render)')
  const pre = await fetch(s.base + '/api/contact', { method: 'OPTIONS', headers: { origin: 'https://my-site.vercel.app', 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type,authorization' } })
  check('preflight from the allowed origin -> 204 + allow headers', pre.status === 204 && pre.headers.get('access-control-allow-origin') === 'https://my-site.vercel.app' && /authorization/i.test(pre.headers.get('access-control-allow-headers')))
  check('wildcard preview URL (https://*.vercel.app) is allowed', (await fetch(s.base + '/api/content', { headers: { origin: 'https://my-site-git-main-me.vercel.app' } })).headers.get('access-control-allow-origin') === 'https://my-site-git-main-me.vercel.app')
  check('preflight from an unknown origin is refused', (await fetch(s.base + '/api/contact', { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST' } })).status === 403)
  check('normal response to an unknown origin carries no allow header', (await fetch(s.base + '/api/content', { headers: { origin: 'https://evil.example' } })).headers.get('access-control-allow-origin') === null)
  check('images can be embedded cross-origin (CORP: cross-origin)', (await fetch(s.base + url)).headers.get('cross-origin-resource-policy') === 'cross-origin')

  console.log('\n[10] Rate limiting still works (per visitor)')
  let last = 0; for (let i = 0; i < 11; i++) last = (await j(s, '/api/testimonials', { method: 'POST', body: {}, headers: { 'true-client-ip': '9.9.9.9' } })).status
  check('11th rapid submission from one visitor -> 429', last === 429, String(last))
  check('a different visitor is unaffected', (await j(s, '/api/testimonials', { method: 'POST', body: {}, headers: { 'true-client-ip': '8.8.8.8' } })).status === 403)

  console.log('\n[11] Persistence across a server restart (same data folder)')
  await s.stop()
  s = await start({ ...demoEnv, ADMIN_PASSWORD: 'a-different-env-password' })
  check('server restarts', await waitReady(s), s.logs())
  const again = await (await j(s, '/api/content')).json()
  check('edited content survived', again.hero.eyebrow === 'Edited in demo mode')
  check('approved testimonial survived', again.testimonials.some(t => t.name === 'Bob'))
  check('uploaded image survived', (await fetch(s.base + url)).status === 200)
  check('changed password survived (env password is first-run only)', (await j(s, '/api/login', { method: 'POST', body: { email: EMAIL, password: 'newpassword1' } })).status === 200)
  await s.stop()

  console.log('\n[12] Resilience')
  fs.writeFileSync(path.join(dir, 'demo-data.json'), '{ this is not json')
  s = await start(demoEnv)
  check('a corrupt data file does not stop the server (starts fresh from seed)', await waitReady(s), s.logs())
  check('...and serves the seed content', (await (await j(s, '/api/content')).json()).hero.eyebrow === seed.hero.eyebrow)
  await s.stop()
  s = await start({ ...demoEnv, DEMO_DATA_DIR: '/dev/null/not-a-folder' })
  check('an unwritable data folder falls back to memory-only', await waitReady(s) && /memory only/i.test(s.logs()), s.logs())
  check('...and editing still works', (await j(s, '/api/admin/content/hero', { method: 'PUT', body: newHero }, (await (await j(s, '/api/login', { method: 'POST', body: { email: EMAIL, password: PASS } })).json()).token)).status === 200)
  await s.stop()
  s = await start({ DEMO_MODE: 'true', DEMO_DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'codize-demo-')) })
  check('with no ADMIN_PASSWORD a random one is generated and logged', await waitReady(s) && /DEMO MODE admin password .*: \S{10,}/.test(s.logs()), s.logs())
  const generated = (s.logs().match(/admin password .*?: (\S+)/) || [])[1]
  check('...and that password logs in (not the old "changeme" default)', (await j(s, '/api/login', { method: 'POST', body: { email: EMAIL, password: generated } })).status === 200 && (await j(s, '/api/login', { method: 'POST', body: { email: EMAIL, password: 'changeme' } })).status === 401)
  await s.stop()

  console.log('\n[13] Without DEMO_MODE the real database is used')
  s = await start({ MONGODB_URI: 'mongodb://127.0.0.1:1/', ADMIN_PASSWORD: PASS })
  const code = await Promise.race([s.exited, sleep(20000).then(() => 'timeout')])
  check('an unreachable database is reported instead of faking data', code === 1 && /Startup failed/.test(s.logs()) && !/DEMO MODE/.test(s.logs()), `exit=${code} ${s.logs()}`)
  await s.stop()

  fs.rmSync(dir, { recursive: true, force: true })
  console.log(`\n${failures ? 'FAILED' : 'ALL PASSED'}: ${total - failures}/${total} checks passed\n`)
  process.exit(failures ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
