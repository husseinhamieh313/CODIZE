const HttpError = require('../utils/httpError')
const store = require('../db')
const clientIp = require('../utils/clientIp')
const { sign } = require('../utils/security')
// 5 password attempts per visitor per 15 minutes. The attempt is counted BEFORE the password is checked, so sending
// many guesses at the same moment doesn't get around it. A correct password clears the count.
const WINDOW = 15 * 60 * 1000, MAX = 5
const key = req => 'login:' + sign('ip:' + clientIp(req)).slice(0, 32) // no raw IP addresses are stored
exports.check = async (req, res, next) => {
  try { next(await store.hit(key(req), WINDOW) > MAX ? new HttpError(429, 'Too many attempts. Try again in 15 minutes.') : undefined) } catch (err) { next(err) }
}
exports.reset = req => store.clear(key(req))
