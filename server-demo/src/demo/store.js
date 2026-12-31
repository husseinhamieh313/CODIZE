/** DEMO MODE data store — the same functions as db/mongo.js, kept in one JSON file plus an uploads folder.
 *
 *   content       key -> JSON value          (keys starting "_" are private, e.g. admin login)
 *   messages      contact-form submissions
 *   submissions   pending testimonials
 *   uploads       id -> mime, bytes on disk
 *
 * Everything is held in memory and written back to disk after each change (write to a temp file, then rename,
 * so a crash can't leave a half-written file). If the folder isn't writable the store keeps working in memory
 * only and says so once. Single process only: that is how the app runs .
 *
 * NOTE: for trying the site on your own computer only.
 */
const fs = require('fs')
const path = require('path')
const { demoDataDir } = require('../config/env')

const FILE = path.join(demoDataDir, 'demo-data.json')
const UPLOADS = path.join(demoDataDir, 'uploads')
const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)))
const empty = () => ({ content: {}, messages: [], submissions: [], uploads: {}, seq: { messages: 0, submissions: 0 } })

let persistent = true
const memUploads = new Map() // used only if the disk isn't writable
const warnOnce = (() => { let done = false; return msg => { if (!done) { done = true; console.warn(msg) } } })()

function load() {
  try { fs.mkdirSync(UPLOADS, { recursive: true }) } catch (err) {
    persistent = false; warnOnce(`Demo store: cannot write to ${demoDataDir} (${err.code}); running in memory only.`)
  }
  try {
    const d = JSON.parse(fs.readFileSync(FILE, 'utf8'))
    return { ...empty(), ...d, seq: { ...empty().seq, ...(d.seq || {}) } }
  } catch (err) {
    if (err.code !== 'ENOENT') { // unreadable/corrupt: keep a copy for inspection and start fresh from the seed
      try { fs.renameSync(FILE, `${FILE}.corrupt-${Date.now()}`) } catch { /* ignore */ }
      console.warn(`Demo store: ${FILE} was unreadable (${err.message}); starting fresh.`)
    }
    return empty()
  }
}
let state = load()

function save() {
  if (!persistent) return
  try {
    const tmp = `${FILE}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(state))
    fs.renameSync(tmp, FILE)
  } catch (err) { persistent = false; warnOnce(`Demo store: could not save to disk (${err.code || err.message}); continuing in memory only.`) }
}

// ---- content ----
exports.getPublic = () => Object.fromEntries(Object.entries(state.content).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [k, clone(v)]))
exports.getContent = key => (key in state.content ? clone(state.content[key]) : null)
exports.setContent = (key, value) => { state.content[key] = clone(value); save() }
exports.insertContentIfMissing = (key, value) => { if (key in state.content) return false; exports.setContent(key, value); return true }
exports.contentKeys = () => Object.keys(state.content)
exports.init = async () => {}
exports.close = async () => {}

// ---- contact messages ----
exports.addMessage = m => { state.messages.push({ id: ++state.seq.messages, ...m, date: new Date().toISOString() }); save() }
exports.listMessages = () => clone([...state.messages].reverse())
exports.removeMessage = id => { state.messages = state.messages.filter(m => m.id !== id); save() }

// ---- testimonial submissions ----
exports.addSubmission = t => { state.submissions.push({ id: ++state.seq.submissions, ...t, date: new Date().toISOString() }); save() }
exports.listSubmissions = () => clone([...state.submissions].reverse())
exports.getSubmission = id => clone(state.submissions.find(s => s.id === id) || null)
exports.removeSubmission = id => { state.submissions = state.submissions.filter(s => s.id !== id); save() }

// ---- uploaded images ----
exports.saveUpload = (id, mime, buf) => {
  if (persistent) {
    try { fs.writeFileSync(path.join(UPLOADS, id), buf) } catch (err) { persistent = false; warnOnce(`Demo store: could not save upload to disk (${err.code}); keeping it in memory.`) }
  }
  if (!persistent) memUploads.set(id, buf)
  state.uploads[id] = mime
  save()
}
exports.findUpload = id => {
  const mime = state.uploads[id]
  if (!mime) return null
  const data = memUploads.get(id) || (() => { try { return fs.readFileSync(path.join(UPLOADS, id)) } catch { return null } })()
  return data ? { mime, data } : null
}

// ---- limits (memory is enough here: the demo is always one single process) ----
const limits = new Map()
const live = key => { const l = limits.get(key); return l && l.expires > Date.now() ? l : null }
exports.hit = (key, ms) => { const l = live(key) || { count: 0, expires: Date.now() + ms }; l.count++; limits.set(key, l); return l.count }
exports.clear = key => { limits.delete(key) }
exports.useOnce = (key, ms) => { if (live(key)) return false; limits.set(key, { count: 1, expires: Date.now() + ms }); return true }
setInterval(() => { for (const key of limits.keys()) if (!live(key)) limits.delete(key) }, 10 * 60 * 1000).unref()
