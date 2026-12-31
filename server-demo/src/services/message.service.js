const store = require('../db')
const HttpError = require('../utils/httpError')
const mail = require('./mail.service')
const { line, block, isEmail } = require('../utils/text')

exports.create = async body => {
  const m = { name: line(body.name, 100), email: line(body.email, 200), phone: line(body.phone, 40).replace(/[^\d+() .-]/g, ''), company: line(body.company, 100), type: line(body.type, 50), message: block(body.message, 3000) }
  if (!m.name || !m.message || !isEmail(m.email)) throw new HttpError(400, 'Please fill in your name, a valid email and a message.')
  await store.addMessage(m)
  await mail.notifyNewMessage(m) // never throws. Waited for, because on Vercel the server may stop right after answering
}
exports.list = () => store.listMessages()
exports.remove = id => store.removeMessage(id)
