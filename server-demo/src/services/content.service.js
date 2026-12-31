const store = require('../db')
const HttpError = require('../utils/httpError')

// Sections editable from the admin dashboard. Keys starting with "_" are private (e.g. the admin credentials).
const EDITABLE = ['site', 'seo', 'hero', 'nav', 'sections', 'pillars', 'stats', 'services', 'why', 'tech', 'process', 'projects', 'testimonials', 'faq', 'footer']
const OBJECTS = ['site', 'seo', 'hero', 'footer'] // every other section is a list
const LINK_KEYS = ['url', 'href', 'secondaryHref', 'image', 'logo']
// Browsers ignore control characters and spaces inside a scheme, so remove them before looking at it.
const unsafe = v => { const m = /^([a-z][a-z0-9+.-]*):/i.exec(String(v).replace(/[\u0000-\u0020]/g, '')); return !!m && !['http', 'https', 'mailto', 'tel'].includes(m[1].toLowerCase()) }
const hasUnsafeLink = o => !!o && typeof o === 'object' && Object.entries(o).some(([k, v]) => (LINK_KEYS.includes(k) && typeof v === 'string' ? unsafe(v) : hasUnsafeLink(v)))
exports.getPublic = () => store.getPublic()
exports.get = key => store.getContent(key)
exports.set = (key, value) => store.setContent(key, value)
exports.insertIfMissing = (key, value) => store.insertContentIfMissing(key, value)
exports.saveEditable = async (key, value) => {
  if (!EDITABLE.includes(key)) throw new HttpError(400, 'Invalid section')
  // A wrong shape would take the public site down; an unsafe link would run code in visitors' browsers.
  if (!value || typeof value !== 'object' || Array.isArray(value) === OBJECTS.includes(key)) throw new HttpError(400, 'Invalid content')
  if (hasUnsafeLink(value)) throw new HttpError(400, 'Links must start with https://, http://, mailto:, tel:, / or #')
  await exports.set(key, value)
}
