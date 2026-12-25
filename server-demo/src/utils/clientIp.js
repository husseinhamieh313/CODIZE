const { clientIpHeader } = require('../config/env')
/** The visitor's IP for rate limiting. Uses the configured trusted header (e.g. true-client-ip on
    Render/Cloudflare) when set, otherwise Express's own req.ip. */
module.exports = req => {
  const v = clientIpHeader && req.headers[clientIpHeader]
  return (v ? String(v).split(',')[0].trim() : '') || req.ip
}
