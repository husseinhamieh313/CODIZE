// Local demo launcher: no database, port 3000. Values already set in the environment still win.
process.env.DEMO_MODE = process.env.DEMO_MODE || 'true'
process.env.PORT = process.env.PORT || '3000'
// No password is written in the code (this repository is public). A random one is made for this computer and kept in a
// local file that git ignores.
if (!process.env.ADMIN_PASSWORD && process.env.DEMO_MODE === 'true') {
  const fs = require('fs'), path = require('path'), f = path.join(__dirname, '.demo-admin-password')
  let pw = ''
  try { pw = fs.readFileSync(f, 'utf8').trim() } catch {}
  if (!pw) { pw = require('crypto').randomBytes(12).toString('base64url'); try { fs.writeFileSync(f, pw, { mode: 0o600 }) } catch {} }
  process.env.ADMIN_PASSWORD = pw
  console.log('Demo admin email: ' + (process.env.ADMIN_EMAIL || 'demo@codize.local') + '\nDemo admin password (unless you changed it in the dashboard): ' + pw)
}
require('./src/index.js')
