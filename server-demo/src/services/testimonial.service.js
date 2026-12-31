const store = require('../db')
const HttpError = require('../utils/httpError')
const content = require('./content.service')
const { line, block } = require('../utils/text')

/** A visitor's submitted testimonial goes here first, pending review — it never appears on the
    live site until an admin approves it (moved into the `testimonials` content list). */
exports.submit = async body => {
  const t = { quote: block(body.quote, 1000), name: line(body.name, 100), position: line(body.position, 100), company: line(body.company, 100) }
  if (!t.quote || !t.name) throw new HttpError(400, 'Please fill in your name and your testimonial.')
  await store.addSubmission(t)
}
exports.list = () => store.listSubmissions()
exports.reject = id => store.removeSubmission(id)
/** Approve: copy the submission onto the live `testimonials` content list, then remove it from the queue. */
exports.approve = async id => {
  const sub = await store.getSubmission(id)
  if (!sub) throw new HttpError(404, 'Submission not found')
  const testimonials = (await content.get('testimonials')) || []
  testimonials.push({ quote: sub.quote, name: sub.name, position: sub.position, company: sub.company })
  await content.set('testimonials', testimonials)
  await exports.reject(id)
}
