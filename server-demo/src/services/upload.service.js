const crypto = require('crypto')
const { pool, ready, sql } = require('../db')
const HttpError = require('../utils/httpError')
const { demoMode } = require('../config/env')
const demo = demoMode ? require('../demo/store') : null
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }
// The first bytes of the file must really be that image type, whatever the browser claims.
const isImage = { 'image/png': b => b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a', 'image/jpeg': b => b.subarray(0, 3).toString('hex') === 'ffd8ff', 'image/gif': b => /^GIF8[79]a/.test(b.subarray(0, 6).toString('latin1')), 'image/webp': b => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' }
const MAX = 5 * 1024 * 1024

/** Images live in the `uploads` table (not on disk), so they survive redeploys and restarts on hosts
    with an ephemeral filesystem such as Render's free tier. Returns a URL like /uploads/<id>.png */
exports.saveImage = async dataUrl => {
  const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(String(dataUrl || ''))
  if (!m || !EXT[m[1]]) throw new HttpError(400, 'Use a PNG, JPG, WEBP or GIF image')
  const buf = Buffer.from(m[2], 'base64')
  if (buf.length > MAX) throw new HttpError(413, 'Image must be under 5 MB')
  if (!isImage[m[1]](buf)) throw new HttpError(400, 'This file is not a real image')
  const id = crypto.randomBytes(8).toString('hex')
  if (demo) demo.saveUpload(id, m[1], buf)
  else {
    await ready
    await pool.request().input('id', sql.VarChar(32), id).input('mime', sql.VarChar(50), m[1]).input('data', sql.VarBinary(sql.MAX), buf)
      .query('INSERT INTO uploads (id, mime, data) VALUES (@id, @mime, @data)')
  }
  return `/uploads/${id}.${EXT[m[1]]}`
}
exports.find = async name => {
  const id = String(name).split('.')[0]
  if (!/^[a-f0-9]{16}$/.test(id)) return null
  if (demo) return demo.findUpload(id)
  await ready
  const { recordset } = await pool.request().input('id', sql.VarChar(32), id).query('SELECT mime, data FROM uploads WHERE id = @id')
  return recordset[0] || null
}
