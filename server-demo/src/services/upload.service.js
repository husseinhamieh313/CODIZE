const crypto = require('crypto')
const store = require('../db')
const HttpError = require('../utils/httpError')
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }
// The first bytes of the file must really be that image type, whatever the browser claims.
const isImage = { 'image/png': b => b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a', 'image/jpeg': b => b.subarray(0, 3).toString('hex') === 'ffd8ff', 'image/gif': b => /^GIF8[79]a/.test(b.subarray(0, 6).toString('latin1')), 'image/webp': b => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' }
const MAX = 3 * 1024 * 1024 // Vercel accepts 4.5 MB per request, and images grow by a third on the way

/** Images live in the database, because hosts like Vercel keep no files. Returns a URL like /uploads/<id>.png */
exports.saveImage = async dataUrl => {
  const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(String(dataUrl || ''))
  if (!m || !EXT[m[1]]) throw new HttpError(400, 'Use a PNG, JPG, WEBP or GIF image')
  const buf = Buffer.from(m[2], 'base64')
  if (buf.length > MAX) throw new HttpError(413, 'Image must be under 3 MB')
  if (!isImage[m[1]](buf)) throw new HttpError(400, 'This file is not a real image')
  const id = crypto.randomBytes(8).toString('hex')
  await store.saveUpload(id, m[1], buf)
  return `/uploads/${id}.${EXT[m[1]]}`
}
exports.find = async name => {
  const id = String(name).split('.')[0]
  if (!/^[a-f0-9]{16}$/.test(id)) return null
  return store.findUpload(id)
}
