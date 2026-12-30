const net = require('net')
const { clientIpHeader } = require('../config/env')
/** The visitor's IP for rate limiting. Uses the configured trusted header (e.g. true-client-ip on
    Render/Cloudflare) when set, otherwise Express's own req.ip. IPv6 visitors own a whole /64 block of
    addresses, so they are limited per block; otherwise a bot could use a new address for every request. */
module.exports = req => {
  const v = clientIpHeader && req.headers[clientIpHeader]
  const ip = ((v ? String(v).split(',')[0].trim() : '') || req.ip || '').replace(/^::ffff:(?=\d+\.)/i, '')
  if (!net.isIPv6(ip)) return ip
  const [head, tail] = ip.split('%')[0].split('::')
  const h = head ? head.split(':') : [], t = tail ? tail.split(':') : []
  const full = tail === undefined ? h : [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t]
  return full.slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(':') + '::/64'
}
