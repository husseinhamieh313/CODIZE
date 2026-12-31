const { MongoClient, Binary } = require('mongodb')
const { mongo } = require('../config/env')

/** MongoDB (Atlas). Collections, all inside the "codize" database:
 *   content      _id = section name, v = its JSON     (names starting with "_" are private, e.g. the admin login)
 *   messages     contact-form messages
 *   submissions  testimonials waiting for approval
 *   uploads      images
 *   counters     last used message / submission number
 *   limits       login tries, form sends and used form tokens; MongoDB deletes them by itself when they expire
 *
 * On Vercel many copies of the server run at once and stop at any time, so limits must live here and not in memory.
 */
// Created on first use, so a missing or mistyped address gives a clear message instead of crashing the server.
let client = null
const connect = () => (client ??= new MongoClient(mongo.uri, { maxPoolSize: 5, maxIdleTimeMS: 60000, serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000, appName: 'codize' }))
const c = name => connect().db(mongo.name).collection(name)

exports.init = async () => {
  await connect().connect()
  await c('limits').createIndex({ expires: 1 }, { expireAfterSeconds: 0 })
}
exports.close = async () => { await client?.close() }

// ---- content ----
exports.getPublic = async () => Object.fromEntries((await c('content').find({ _id: /^[^_]/ }).toArray()).map(d => [d._id, d.v]))
exports.contentKeys = () => c('content').distinct('_id')
exports.getContent = async key => (await c('content').findOne({ _id: String(key) }))?.v ?? null
exports.setContent = async (key, value) => { await c('content').replaceOne({ _id: String(key) }, { v: value, updatedAt: new Date() }, { upsert: true }) }
/** Returns true only for the one caller that really created it. */
exports.insertContentIfMissing = async (key, value) => {
  try { await c('content').insertOne({ _id: String(key), v: value, updatedAt: new Date() }); return true } catch (err) { if (err.code === 11000) return false; throw err }
}

// ---- numbered lists (messages, testimonial submissions) ----
const nextId = async name => (await retryDuplicate(() => c('counters').findOneAndUpdate({ _id: name }, { $inc: { n: 1 } }, { upsert: true, returnDocument: 'after' }))).n
// Two first-ever writes at the same moment can collide while creating the same document; trying again settles it.
async function retryDuplicate(fn) { try { return await fn() } catch (err) { if (err.code !== 11000) throw err; return fn() } }
const add = async (name, doc) => { await c(name).insertOne({ _id: await nextId(name), ...doc, date: new Date() }) }
const out = ({ _id, ...rest }) => ({ id: _id, ...rest })
const list = async name => (await c(name).find().sort({ _id: -1 }).limit(1000).toArray()).map(out)
const remove = async (name, id) => { await c(name).deleteOne({ _id: Number(id) }) }
exports.addMessage = m => add('messages', m)
exports.listMessages = () => list('messages')
exports.removeMessage = id => remove('messages', id)
exports.addSubmission = t => add('submissions', t)
exports.listSubmissions = () => list('submissions')
exports.getSubmission = async id => { const d = await c('submissions').findOne({ _id: Number(id) }); return d && out(d) }
exports.removeSubmission = id => remove('submissions', id)

// ---- images ----
exports.saveUpload = async (id, mime, buf) => { await c('uploads').insertOne({ _id: id, mime, data: new Binary(buf), createdAt: new Date() }) }
exports.findUpload = async id => { const d = await c('uploads').findOne({ _id: String(id) }); return d && { mime: d.mime, data: Buffer.from(d.data.buffer) } }

// ---- limits ----
/** Counts one use of `key` and returns how many there were in the current window. One atomic step, so sending many
    requests at the same moment can't slip past a limit. */
exports.hit = async (key, windowMs) => {
  const now = new Date(), fresh = new Date(now.getTime() + windowMs), active = { $gt: ['$expires', now] }
  const d = await retryDuplicate(() => c('limits').findOneAndUpdate({ _id: key },
    [{ $set: { count: { $cond: [active, { $add: ['$count', 1] }, 1] }, expires: { $cond: [active, '$expires', fresh] } } }],
    { upsert: true, returnDocument: 'after' }))
  return d.count
}
exports.clear = async key => { await c('limits').deleteOne({ _id: key }) }
/** Marks a one-time value as used. Returns false if it was used before. */
exports.useOnce = async (key, ms) => {
  try { await c('limits').insertOne({ _id: key, count: 1, expires: new Date(Date.now() + ms) }); return true } catch (err) { if (err.code === 11000) return false; throw err }
}
