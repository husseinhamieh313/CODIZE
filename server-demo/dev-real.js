// Starts the REAL backend (local SQL Server, no demo mode). Nothing secret is stored in any file:
// the SQL password is typed into this window each time (input is hidden), unless DB_PASSWORD is already set.
const readline = require('readline')
// Pull ONLY the email / admin / secret settings from the old server/.env (never its database settings).
;(() => {
  const fs = require('fs'), path = require('path')
  const allow = new Set(['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM', 'MAIL_TO', 'NOTIFY_EMAIL', 'RESEND_API_KEY', 'ADMIN_PASSWORD', 'SECRET'])
  try {
    fs.readFileSync(path.join(__dirname, '..', 'server', '.env'), 'utf8').split('\n').forEach(line => {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)
      if (m && allow.has(m[1]) && !process.env[m[1]] && m[2]) process.env[m[1]] = m[2]
    })
  } catch { /* no old .env - fine */ }
  if (!process.env.MAIL_TO && process.env.NOTIFY_EMAIL) process.env.MAIL_TO = process.env.NOTIFY_EMAIL
})()
const d = (k, v) => { if (!process.env[k]) process.env[k] = v }
d('DEMO_MODE', 'false'); d('DB_SERVER', 'localhost'); d('DB_PORT', '1433'); d('DB_NAME', 'codize-new')
d('DB_USER', 'sa'); d('DB_AUTO_CREATE', 'false'); d('PORT', '3000')

// A login secret that survives restarts, kept in a local file (never committed; see .gitignore) instead of .env.
if (!process.env.SECRET) {
  const fs = require('fs'), path = require('path'), crypto = require('crypto')
  const f = path.join(__dirname, '.secret')
  try { process.env.SECRET = fs.readFileSync(f, 'utf8').trim() } catch {}
  if (!process.env.SECRET) { process.env.SECRET = crypto.randomBytes(32).toString('hex'); try { fs.writeFileSync(f, process.env.SECRET) } catch {} }
}

function ask(question, { hidden = false, fallback = '' } = {}) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    if (hidden) { rl._writeToOutput = s => { if (s.includes(question)) process.stdout.write(s) } }
    rl.question(question, answer => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(answer || fallback) })
  })
}

// If the port is taken (usually an old server still running), say what holds it and offer to stop it.
function portBusy(port) {
  return new Promise(resolve => {
    const t = require('net').createServer().once('error', () => resolve(true)).once('listening', () => t.close(() => resolve(false)))
    t.listen(port)
  })
}
async function freePort(port) {
  if (!(await portBusy(port))) return
  const { execSync } = require('child_process')
  let pid = ''
  try {
    const out = execSync('netstat -ano -p tcp', { encoding: 'utf8' })
    const line = out.split('\n').find(l => new RegExp(':' + port + '\\s+\\S+\\s+LISTENING').test(l))
    pid = line ? line.trim().split(/\s+/).pop() : ''
  } catch {}
  let name = ''
  if (pid) { try { name = execSync('tasklist /FI "PID eq ' + pid + '" /FO CSV /NH', { encoding: 'utf8' }).split(',')[0].replace(/"/g, '') } catch {} }
  console.log('\nPort ' + port + ' is already in use' + (pid ? ' by ' + (name || 'a program') + ' (PID ' + pid + ')' : '') + ' - probably an old Codize server window.')
  if (!pid) { console.log('Close the old server window and run this again.'); process.exit(1) }
  const a = await ask('Stop it now so the real server can use port ' + port + '? (y/N): ')
  if (!/^y/i.test(a)) { console.log('Not stopped. Close that window and run this again.'); process.exit(1) }
  try { execSync('taskkill /PID ' + pid + ' /F', { stdio: 'ignore' }) } catch { console.log('Could not stop it. Close it manually.'); process.exit(1) }
  await new Promise(r => setTimeout(r, 1000))
}

;(async () => {
  console.log('Codize REAL mode -> SQL Server "' + process.env.DB_SERVER + '", database "' + process.env.DB_NAME + '", user "' + process.env.DB_USER + '"')
  if (!process.env.DB_PASSWORD) process.env.DB_PASSWORD = await ask('SQL Server password for ' + process.env.DB_USER + ' (typing is hidden): ', { hidden: true })
  const reset = process.argv.includes('--reset-admin')
  if (reset) { process.env.RESET_ADMIN = 'true'; delete process.env.ADMIN_PASSWORD }
  if (!process.env.ADMIN_PASSWORD) process.env.ADMIN_PASSWORD = await ask((reset ? 'NEW admin dashboard password' : 'Admin dashboard password (only used if no safe admin password exists yet') + (reset ? ' (' : '; ') + 'at least 12 characters, Enter = make one for me): ', { hidden: true })
  await freePort(Number(process.env.PORT))
  require('./src/index.js')
})()
