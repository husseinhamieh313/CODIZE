const store = require('./index')
const { adminPassword, adminPasswordGenerated, demoMode, configProblems } = require('../config/env')
const authService = require('../services/auth.service')
const seedData = require('./seed.json')

async function prepare() {
  if (configProblems.length) throw new Error('Settings missing or unsafe: ' + configProblems.join('; '))
  await store.init()
  // Fills missing content from seed.json. Existing (edited) content is never overwritten.
  const have = new Set(await store.contentKeys())
  await Promise.all(Object.entries(seedData).filter(([k]) => !have.has(k)).map(([k, v]) => store.insertContentIfMissing(k, v)))
  const why = await authService.ensureAdmin(adminPassword)
  if (why === 'replaced') console.warn('SECURITY: the admin account was using a password published on GitHub. It has been replaced and old logins no longer work.')
  if (why === 'reset') console.log('Admin password reset. Old logins no longer work.')
  if (why && adminPasswordGenerated) console.log(`${demoMode ? 'DEMO MODE admin' : 'New admin'} password (generated, save it now): ${adminPassword}`)
}

let ready = null, failedAt = 0
/** Prepares the database once and remembers it. After a failure it tries again, at most every 3 seconds. */
module.exports = function ensureReady() {
  if (ready && failedAt && Date.now() - failedAt > 3000) ready = null
  if (!ready) {
    failedAt = 0
    ready = prepare()
    ready.catch(err => { failedAt = Date.now(); console.error('Database not ready:', err.message) })
  }
  return ready
}
