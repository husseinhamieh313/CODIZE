const { pool, ready, sql } = require('../db')
const HttpError = require('../utils/httpError')
const { demoMode } = require('../config/env')
const demo = demoMode ? require('../demo/store') : null // JSON file store, used instead of SQL in DEMO_MODE

// Sections editable from the admin dashboard. Keys starting with "_" are private (e.g. the admin credentials).
const EDITABLE = ['site', 'seo', 'hero', 'nav', 'sections', 'pillars', 'stats', 'services', 'why', 'tech', 'process', 'projects', 'testimonials', 'faq', 'footer']
const OBJECTS = ['site', 'seo', 'hero', 'footer'] // every other section is a list
const LINK_KEYS = ['url', 'href', 'secondaryHref', 'image', 'logo']
// Browsers ignore control characters and spaces inside a scheme, so remove them before looking at it.
const unsafe = v => { const m = /^([a-z][a-z0-9+.-]*):/i.exec(String(v).replace(/[\u0000-\u0020]/g, '')); return !!m && !['http', 'https', 'mailto', 'tel'].includes(m[1].toLowerCase()) }
const hasUnsafeLink = o => !!o && typeof o === 'object' && Object.entries(o).some(([k, v]) => (LINK_KEYS.includes(k) && typeof v === 'string' ? unsafe(v) : hasUnsafeLink(v)))
const parse = v => (typeof v === 'string' ? JSON.parse(v) : v)

exports.getPublic = async () => {
  if (demo) return demo.getPublic()
  await ready
  const { recordset } = await pool.request().query("SELECT k, v FROM content WHERE k NOT LIKE '[_]%'")
  return Object.fromEntries(recordset.map(r => [r.k, parse(r.v)]))
}
exports.get = async key => {
  if (demo) return demo.getContent(key)
  await ready
  const { recordset } = await pool.request().input('k', sql.VarChar(50), key).query('SELECT v FROM content WHERE k = @k')
  return recordset[0] ? parse(recordset[0].v) : null
}
exports.set = async (key, value) => {
  if (demo) return demo.setContent(key, value)
  await ready
  await pool.request().input('k', sql.VarChar(50), key).input('v', sql.NVarChar(sql.MAX), JSON.stringify(value)).query(`
    MERGE content AS target USING (SELECT @k AS k, @v AS v) AS src ON target.k = src.k
    WHEN MATCHED THEN UPDATE SET v = src.v, updated_at = SYSUTCDATETIME()
    WHEN NOT MATCHED THEN INSERT (k, v) VALUES (src.k, src.v);
  `)
}
exports.insertIfMissing = async (key, value) => {
  if (demo) return demo.insertContentIfMissing(key, value)
  await ready
  await pool.request().input('k', sql.VarChar(50), key).input('v', sql.NVarChar(sql.MAX), JSON.stringify(value)).query(
    'IF NOT EXISTS (SELECT 1 FROM content WHERE k = @k) INSERT INTO content (k, v) VALUES (@k, @v)'
  )
}
exports.saveEditable = async (key, value) => {
  if (!EDITABLE.includes(key)) throw new HttpError(400, 'Invalid section')
  // A wrong shape would take the public site down; an unsafe link would run code in visitors' browsers.
  if (!value || typeof value !== 'object' || Array.isArray(value) === OBJECTS.includes(key)) throw new HttpError(400, 'Invalid content')
  if (hasUnsafeLink(value)) throw new HttpError(400, 'Links must start with https://, http://, mailto:, tel:, / or #')
  await exports.set(key, value)
}
