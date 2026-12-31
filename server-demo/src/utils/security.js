const crypto = require('crypto')
const { promisify } = require('util')
const { secret, adminEmail } = require('../config/env')
const scrypt = promisify(crypto.scrypt) // async, so password checks never freeze the site for other visitors

const safeEqual = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b) }

// Passwords: scrypt with per-password salt
const hashPassword = async (pw, salt = crypto.randomBytes(16).toString('hex')) => ({ salt, hash: (await scrypt(pw, salt, 64)).toString('hex') })
const verifyPassword = async (pw, rec) => !!rec && pw.length <= 200 && safeEqual((await scrypt(pw, rec.salt, 64)).toString('hex'), rec.hash)

const sign = v => crypto.createHmac('sha256', secret).update(v).digest('hex')

// Session tokens: "<expiry>.<id>.<hmac>". The password hash and the admin email are part of what is signed, so changing either
// instantly ends every session, and knowing SECRET alone is not enough to forge a login.
const SESSION_MS = 8 * 3600 * 1000
const createToken = rec => {
  const body = `${Date.now() + SESSION_MS}.${crypto.randomBytes(12).toString('hex')}`
  return `${body}.${sign(`session:${body}:${rec.hash}:${adminEmail}`)}`
}
/** Returns { id, exp } for a valid token, otherwise null. */
const readToken = (token, rec) => {
  const [exp, id, sig, extra] = String(token || '').split('.')
  if (!rec || !exp || !id || !sig || extra !== undefined || !(Number(exp) > Date.now())) return null
  return safeEqual(sig, sign(`session:${exp}.${id}:${rec.hash}:${adminEmail}`)) ? { id, exp: Number(exp) } : null
}
module.exports = { hashPassword, verifyPassword, createToken, readToken, sign, safeEqual }
