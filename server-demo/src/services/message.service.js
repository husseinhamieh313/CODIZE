const { pool, ready, sql } = require('../db')
const HttpError = require('../utils/httpError')
const mail = require('./mail.service')
const { demoMode } = require('../config/env')
const demo = demoMode ? require('../demo/store') : null
const { line, block, isEmail } = require('../utils/text')

exports.create = async body => {
  const m = { name: line(body.name, 100), email: line(body.email, 200), phone: line(body.phone, 40).replace(/[^\d+() .-]/g, ''), company: line(body.company, 100), type: line(body.type, 50), message: block(body.message, 3000) }
  if (!m.name || !m.message || !isEmail(m.email)) throw new HttpError(400, 'Please fill in your name, a valid email and a message.')
  if (demo) demo.addMessage(m)
  else {
    await ready
    await pool.request()
      .input('name', sql.NVarChar(100), m.name).input('email', sql.VarChar(200), m.email).input('phone', sql.VarChar(40), m.phone)
      .input('company', sql.NVarChar(100), m.company).input('type', sql.NVarChar(50), m.type).input('message', sql.NVarChar(sql.MAX), m.message)
      .query('INSERT INTO messages (name, email, phone, company, type, message) VALUES (@name, @email, @phone, @company, @type, @message)')
  }
  try { mail.notifyNewMessage(m) } catch { /* belt-and-suspenders: notifyNewMessage already self-catches internally */ }
}
exports.list = async () => {
  if (demo) return demo.listMessages()
  await ready
  return (await pool.request().query('SELECT id, name, email, phone, company, type, message, date FROM messages ORDER BY id DESC')).recordset
}
exports.remove = async id => {
  if (demo) return demo.removeMessage(id)
  await ready
  await pool.request().input('id', sql.Int, id).query('DELETE FROM messages WHERE id = @id')
}
