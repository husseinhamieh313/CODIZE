const auth = require('../services/auth.service')
exports.bearer = req => (/^Bearer (\S+)$/.exec(req.headers.authorization || '') || [])[1] || ''
/** Every /api/admin route goes through this. The /admin page itself is only an empty shell without a valid session. */
exports.requireAdmin = async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store')
    if (await auth.verify(exports.bearer(req))) return next()
    res.status(401).json({ error: 'Unauthorized' })
  } catch (err) { next(err) }
}
