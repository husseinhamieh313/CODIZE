const nodemailer = require('nodemailer')
const { mail } = require('../config/env')

// Two ways to send, chosen by which settings exist (first match wins):
//   1. RESEND_API_KEY -> Resend's HTTPS API. Works on hosts that block SMTP ports (Render's free tier does).
//   2. SMTP_HOST      -> classic SMTP (Gmail etc.) via nodemailer.
// Neither set -> email is off; messages are still saved to the database.
let transporter = null
if (!mail.resendKey && mail.host) {
  transporter = nodemailer.createTransport({
    host: mail.host, port: mail.port, secure: mail.secure, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000,
    auth: mail.user ? { user: mail.user, pass: mail.pass } : undefined,
  })
}
const mode = mail.resendKey ? 'resend' : transporter ? 'smtp' : 'off'
if (mode === 'off') console.warn('WARNING: no RESEND_API_KEY or SMTP_HOST set — contact form messages will be saved but not emailed')
console.log(mode === 'off' ? 'Email notifications: OFF' : `Email notifications: ON via ${mode} (sending to ${mail.to || '(MAIL_TO not set)'})`)

const store = require('../db')
const escapeHtml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

async function sendViaResend(msg) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Bearer ${mail.resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: mail.from, to: [mail.to], subject: msg.subject, text: msg.text, html: msg.html, reply_to: msg.replyTo }),
  })
  if (!res.ok) throw new Error(`Resend responded ${res.status}: ${await res.text()}`)
}

/** Emails a new contact-form submission to the site owner. Never throws — a failed send should
    never fail the contact form request; the message is already safely saved in the database. */
exports.notifyNewMessage = async m => {
  if (mode === 'off' || !mail.to) return
  const msg = {
    replyTo: m.email,
    subject: `New website message from ${m.name}`,
    text: `Name: ${m.name}\nEmail: ${m.email}\nPhone: ${m.phone || '—'}\nCompany: ${m.company || '—'}\nProject type: ${m.type || '—'}\n\n${m.message}`,
    html: `
        <p><b>Name:</b> ${escapeHtml(m.name)}<br>
        <b>Email:</b> ${escapeHtml(m.email)}<br>
        <b>Phone:</b> ${escapeHtml(m.phone || '—')}<br>
        <b>Company:</b> ${escapeHtml(m.company || '—')}<br>
        <b>Project type:</b> ${escapeHtml(m.type || '—')}</p>
        <p>${escapeHtml(m.message).replace(/\n/g, '<br>')}</p>
      `,
  }
  try {
    // At most 30 emails an hour, so a spam wave can't flood the inbox or use up the email quota. Nothing is lost:
    // every message is still in the admin dashboard.
    if (await store.hit('emails', 3600 * 1000) > 30) return console.warn('Email limit reached (30 per hour): message saved in the dashboard, not emailed')
    if (mode === 'resend') await sendViaResend(msg)
    else await transporter.sendMail({ from: mail.from, to: mail.to, ...msg })
  } catch (err) {
    console.error('Failed to send message notification email:', err.message)
  }
}
