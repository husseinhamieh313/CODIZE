const contentService = require('./content.service')
const HttpError = require('../utils/httpError')
const { publicPasswords, passwordProblem, resetAdmin, adminEmail } = require('../config/env')
const { hashPassword, verifyPassword, createToken, readToken, sign, safeEqual } = require('../utils/security')
const KEY = '_admin' // { salt, hash, safe: checked against the public passwords, revoked: { sessionId: expiry } }

const newRecord = async pw => ({ ...(await hashPassword(pw)), safe: true })

/** Makes sure a safe admin account exists. Returns why the password was set just now, or '' if it was left alone. */
exports.ensureAdmin = async initialPassword => {
  const rec = await contentService.get(KEY)
  if (rec?.safe && !resetAdmin) return ''
  if (!rec) return (await contentService.insertIfMissing(KEY, await newRecord(initialPassword))) ? 'created' : ''
  let why = resetAdmin ? 'reset' : ''
  // An account still using a password that is published on GitHub is replaced: anybody could log in with it.
  if (!why) for (const pw of publicPasswords) if (await verifyPassword(pw, rec)) { why = 'replaced'; break }
  await contentService.set(KEY, why ? await newRecord(initialPassword) : { ...rec, safe: true }) // remember it was checked
  return why
}
/** Both parts are always checked, and any mistake gives the same answer in the same time, so nobody can learn which part was right. */
exports.login = async (email, password) => {
  const rec = await contentService.get(KEY)
  const passwordOk = await verifyPassword(String(password || ''), rec)
  const emailOk = safeEqual(sign('email:' + String(email || '').trim().toLowerCase()), sign('email:' + adminEmail))
  if (!passwordOk || !emailOk) throw new HttpError(401, 'Wrong email or password')
  return createToken(rec)
}
exports.verify = async token => {
  if (!token) return false
  const rec = await contentService.get(KEY)
  const session = readToken(token, rec)
  return !!session && !(rec.revoked || {})[session.id]
}
/** Ends this session on the server, so a copied token stops working too. */
exports.logout = async token => {
  const rec = await contentService.get(KEY)
  const session = readToken(token, rec)
  if (!session) return
  const alive = Object.entries(rec.revoked || {}).filter(([, exp]) => exp > Date.now())
  await contentService.set(KEY, { ...rec, revoked: { ...Object.fromEntries(alive), [session.id]: session.exp } })
}
/** Changes the password, which ends every session, and returns a new token for the person who changed it. */
exports.changePassword = async (current, next) => {
  if (!(await verifyPassword(String(current || ''), await contentService.get(KEY)))) throw new HttpError(403, 'Current password is wrong')
  const problem = passwordProblem(String(next || ''))
  if (problem) throw new HttpError(400, problem)
  const rec = await newRecord(String(next))
  await contentService.set(KEY, rec)
  return createToken(rec)
}
