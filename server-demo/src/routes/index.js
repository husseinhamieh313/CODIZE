const router = require('express').Router()
const { demoMode } = require('../config/env')
const wrap = require('../utils/asyncHandler')
const { requireAdmin } = require('../middleware/auth')
const formGuard = require('../middleware/formGuard')
const HttpError = require('../utils/httpError')
const limiter = require('../middleware/loginLimiter')
const rateLimit = require('../middleware/rateLimit')
const content = require('../controllers/content.controller')
const authCtrl = require('../controllers/auth.controller')
const messages = require('../controllers/message.controller')
const upload = require('../controllers/upload.controller')
const testimonials = require('../controllers/testimonial.controller')

// Render (and uptime monitors) poll this; it deliberately doesn't touch the database.
router.get('/health', (req, res) => res.json({ ok: true, demo: demoMode }))

router.use(rateLimit.general)

router.param('id', (req, res, next, id) => next(/^\d{1,9}$/.test(id) ? undefined : new HttpError(404, 'Not found')))

// Public
router.get('/form-token', formGuard.issue)
router.get('/content', wrap(content.getPublic))
router.post('/contact', rateLimit.formSubmission, formGuard.check, wrap(messages.create))
router.post('/testimonials', rateLimit.formSubmission, formGuard.check, wrap(testimonials.submit))
router.post('/login', limiter.check, wrap(authCtrl.login))

// Admin (requires a valid session; also enforced in app.js before request bodies are read)
router.use('/admin', requireAdmin)
router.post('/admin/logout', wrap(authCtrl.logout))
router.put('/admin/content/:key', wrap(content.save))
router.post('/admin/password', limiter.check, wrap(authCtrl.changePassword))
router.post('/admin/upload', wrap(upload.image))
router.get('/admin/messages', wrap(messages.list))
router.delete('/admin/messages/:id', wrap(messages.remove))
router.get('/admin/testimonial-submissions', wrap(testimonials.list))
router.post('/admin/testimonial-submissions/:id/approve', wrap(testimonials.approve))
router.delete('/admin/testimonial-submissions/:id', wrap(testimonials.reject))

module.exports = router
