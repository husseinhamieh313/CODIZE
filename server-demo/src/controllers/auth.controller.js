const auth = require('../services/auth.service')
const limiter = require('../middleware/loginLimiter')
const clientIp = require('../utils/clientIp')
exports.login = async (req, res, next) => {
  try { const token = await auth.login(req.body.password); limiter.reset(clientIp(req)); res.json({ token }) }
  catch (e) { if (e.status === 401) limiter.fail(clientIp(req)); next(e) }
}
exports.changePassword = async (req, res) => { await auth.changePassword(req.body.current, req.body.next); res.json({ ok: true }) }
