/* Attacks the real server and checks that every attack fails. No database needed.  Run:  npm run test:security */
const { spawn } = require('child_process'), crypto = require('crypto'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net')
const ROOT = path.join(__dirname, '..'), PASS = 'a-Str0ng-test-password', EMAIL = 'boss@example.com'
let failed = 0, total = 0
const check = (name, ok, extra = '') => { total++; if (!ok) failed++; console.log(`${ok ? '  BLOCKED/OK ' : '  FAILED     '} ${name}${ok ? '' : '  -> ' + extra}`) }
const sleep = ms => new Promise(r => setTimeout(r, ms))
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'codize-sec-'))
const freePort = () => new Promise(res => { const s = net.createServer(); s.listen(0, () => { const p = s.address().port; s.close(() => res(p)) }) })
async function boot(env = {}) {
  const port = await freePort(), p = spawn(process.execPath, [path.join(ROOT, 'src/index.js')], { env: { PATH: process.env.PATH, DEMO_MODE: 'true', PORT: port, DEMO_DATA_DIR: tmp(), ADMIN_PASSWORD: PASS, ADMIN_EMAIL: EMAIL, ...env } })
  let logs = ''; p.stdout.on('data', d => (logs += d)); p.stderr.on('data', d => (logs += d))
  const base = `http://127.0.0.1:${port}`
  for (let i = 0; i < 60 && !/Database ready/.test(logs); i++) await sleep(100)
  const call = (m, u, body, token, h = {}) => fetch(base + u, { method: m, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}), ...h }, body: body === undefined ? undefined : JSON.stringify(body) })
  return { base, call, logs: () => logs, login: async (pw, email = EMAIL) => (await call('POST', '/api/login', { email, password: pw })), stop: () => new Promise(r => { p.on('exit', r); p.kill() }) }
}
;(async () => {
  console.log('\n[1] Can a regular person get into the admin?')
  let s = await boot()
  for (const [m, u] of [['GET', '/api/admin/messages'], ['GET', '/api/admin/testimonial-submissions'], ['GET', '/API/ADMIN/messages'], ['GET', '/api//admin/messages'], ['GET', '/api/%61dmin/messages'], ['PUT', '/api/admin/content/hero'], ['POST', '/api/admin/password'], ['POST', '/api/admin/upload'], ['POST', '/api/admin/logout'], ['DELETE', '/api/admin/messages/1'], ['POST', '/api/admin/testimonial-submissions/1/approve'], ['DELETE', '/api/admin/testimonial-submissions/1']]) {
    const r = await s.call(m, u, m === 'GET' ? undefined : {}); check(`${m} ${u} without login`, [401, 404].includes(r.status), r.status)
  }
  check('admin password hash is not in the public content', !/_admin|"salt"/.test(await (await s.call('GET', '/api/content')).text()))
  const t1 = (await (await s.login(PASS)).json()).token, t2 = (await (await s.login(PASS)).json()).token
  check('the real password works', (await s.call('GET', '/api/admin/messages', undefined, t1)).status === 200)
  const [exp, id, sig] = t1.split('.')
  check('token with a longer expiry', (await s.call('GET', '/api/admin/messages', undefined, `${+exp + 9e9}.${id}.${sig}`)).status === 401)
  await s.call('POST', '/api/admin/logout', {}, t1)
  check('copied token after logout', (await s.call('GET', '/api/admin/messages', undefined, t1)).status === 401)
  check('other sessions stay signed in', (await s.call('GET', '/api/admin/messages', undefined, t2)).status === 200)
  check('weak new password', (await s.call('POST', '/api/admin/password', { current: PASS, next: 'password123' }, t2)).status === 400)
  check('public new password', (await s.call('POST', '/api/admin/password', { current: PASS, next: 'codize-demo-2026' }, t2)).status === 400)
  const ch = await (await s.call('POST', '/api/admin/password', { current: PASS, next: 'another-L0ng-password' }, t2)).json()
  check('stolen token after a password change', (await s.call('GET', '/api/admin/messages', undefined, t2)).status === 401)
  check('the person who changed it stays signed in', (await s.call('GET', '/api/admin/messages', undefined, ch.token)).status === 200)
  console.log('\n[2] Harmful admin content')
  const put = (k, v) => s.call('PUT', '/api/admin/content/' + k, v, ch.token)
  check('javascript: link', (await put('nav', [{ label: 'x', href: 'java\nscript:alert(1)' }])).status === 400)
  check('wrong shape that would crash the site', (await put('services', {})).status === 400)
  check('normal links still save', (await put('nav', [{ label: 'x', href: '#services' }, { label: 'y', href: 'https://a.b' }])).status === 200)
  check('HTML pretending to be a PNG', (await s.call('POST', '/api/admin/upload', { data: 'data:image/png;base64,' + Buffer.from('<script>1</script>').toString('base64') }, ch.token)).status === 400)
  await s.stop()

  console.log('\n[3] Public passwords and secrets')
  for (const pw of ['codize-demo-2026', 'changeme', 'change-me']) { s = await boot({ ADMIN_PASSWORD: pw }); check(`password "${pw}" from GitHub`, (await s.login(pw)).status === 401); await s.stop() }
  s = await boot({ SECRET: 'long-random-string' })
  const e = String(Date.now() + 9e6), hm = v => crypto.createHmac('sha256', 'long-random-string').update(v).digest('hex')
  check('token forged with the example SECRET (old format)', (await s.call('GET', '/api/admin/messages', undefined, `${e}.${hm(e)}`)).status === 401)
  await s.stop()
  const dir = tmp(), salt = 'aa'
  fs.writeFileSync(path.join(dir, 'demo-data.json'), JSON.stringify({ content: { _admin: { salt, hash: crypto.scryptSync('codize-demo-2026', salt, 64).toString('hex') } } }))
  s = await boot({ DEMO_DATA_DIR: dir })
  check('existing account with the public password is replaced', (await s.login('codize-demo-2026')).status === 401 && (await s.login(PASS)).status === 200)
  await s.stop()
  s = await boot({ DEMO_DATA_DIR: dir, ADMIN_PASSWORD: 'brand-new-password-1' }); check('normal restart keeps the password', (await s.login(PASS)).status === 200); await s.stop()
  s = await boot({ DEMO_DATA_DIR: dir, ADMIN_PASSWORD: 'brand-new-password-1', RESET_ADMIN: 'true' }); check('reset-admin sets a new one', (await s.login('brand-new-password-1')).status === 200 && (await s.login(PASS)).status === 401); await s.stop()

  console.log('\n[3b] Email + password')
  s = await boot()
  const time = async (pw, em) => { const t = process.hrtime.bigint(), r = await s.login(pw, em); return { status: r.status, body: await r.text(), ms: Number(process.hrtime.bigint() - t) / 1e6 } }
  const wrongEmail = await time(PASS, 'other@example.com'), wrongPass = await time('nope-nope-nope'), none = await time(PASS, null)
  check('right password with a wrong or missing email', wrongEmail.status === 401 && none.status === 401)
  check('a wrong email and a wrong password get exactly the same answer', wrongEmail.body === wrongPass.body && wrongPass.status === 401, wrongEmail.body + wrongPass.body)
  check('...in about the same time', Math.abs(wrongEmail.ms - wrongPass.ms) < 60, `${wrongEmail.ms} / ${wrongPass.ms} ms`)
  check('capital letters or spaces in the email do not matter', (await s.login(PASS, '  Boss@Example.com ')).status === 200)
  check('the admin email is not visible anywhere public', !(await (await s.call('GET', '/api/content')).text()).includes(EMAIL) && !(await (await s.call('GET', '/api/health')).text()).includes(EMAIL))
  await s.stop()

  console.log('\n[4] Password-guessing bots')
  s = await boot()
  let r = await Promise.all(Array.from({ length: 60 }, (_, i) => s.login('x' + i).then(x => x.status)))
  check('60 guesses at the same moment: only 5 are checked', r.filter(x => x === 401).length === 5, r.join())
  await s.stop(); s = await boot(); r = []
  for (let i = 0; i < 30; i++) r.push((await s.call('POST', '/api/login', { password: 'x' }, '', { 'x-forwarded-for': '7.7.7.' + i })).status)
  check('30 guesses with faked IP addresses: only 5 are checked', r.filter(x => x === 401).length === 5, r.join())
  await s.stop(); s = await boot({ CLIENT_IP_HEADER: 'true-client-ip' }); r = []
  for (let i = 0; i < 12; i++) r.push((await s.call('POST', '/api/login', { password: 'x' }, '', { 'true-client-ip': '2a01:4f8:1:2::' + i })).status)
  check('one IPv6 network rotating its addresses: only 5 are checked', r.filter(x => x === 401).length === 5, r.join())
  await s.stop()

  console.log('\n[5] Spam bots on the forms')
  s = await boot()
  const msg = { name: 'Ann', email: 'ann@example.com', message: 'Hello' }, send = b => s.call('POST', '/api/contact', { ...msg, ...b }).then(x => x.status)
  const ft = async () => (await (await s.call('GET', '/api/form-token')).json()).token
  check('direct post without opening the site', (await send({})) === 403)
  check('faked form token', (await send({ formToken: `${Date.now() - 5000}.abc.def` })) === 403)
  const f = await ft(); check('sent instantly', (await send({ formToken: f })) === 403)
  await sleep(2700)
  check('hidden field filled in', (await send({ formToken: f, hp_field: 'http://spam' })) === 400)
  check('email that adds a hidden recipient', (await send({ formToken: f, email: 'a@b.co?bcc=evil@x.io' })) === 400)
  check('link spam', (await send({ formToken: f, message: 'http://a '.repeat(9) })) === 400)
  check('a real person gets through', (await send({ formToken: f })) === 201)
  check('same form token again', (await send({ formToken: f })) === 403)
  check('huge request', (await s.call('POST', '/api/contact', { message: 'x'.repeat(100000) })).status === 413)
  const h = (await s.call('GET', '/api/health')).headers
  check('security headers are present', /script-src 'self';/.test(h.get('content-security-policy')) && h.get('x-content-type-options') === 'nosniff' && !h.get('x-powered-by'))
  await s.stop()
  console.log(`\n${failed ? 'FAILED' : 'ALL PASSED'}: ${total - failed}/${total}\n`); process.exit(failed ? 1 : 0)
})().catch(err => { console.error(err); process.exit(1) })
