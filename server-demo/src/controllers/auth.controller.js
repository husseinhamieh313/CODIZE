const auth = require('../services/auth.service')
const limiter = require('../middleware/loginLimiter')
const clientIp = require('../utils/clientIp')
const { bearer } = require('../middleware/auth')
const body = req => req.body || {}
exports.login = async (req, res) => { const token = await auth.login(body(req).password); limiter.reset(clientIp(req)); res.set('Cache-Control', 'no-store').json({ token }) }
exports.logout = async (req, res) => { await auth.logout(bearer(req)); res.json({ ok: true }) }
exports.changePassword = async (req, res) => { const token = await auth.changePassword(body(req).current, body(req).next); limiter.reset(clientIp(req)); res.json({ ok: true, token }) }
