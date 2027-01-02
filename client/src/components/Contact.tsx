import { useState, type FormEvent } from 'react'
import { Phone, MapPin, Send, ArrowUpRight } from 'lucide-react'
import { Reveal } from './Reveal'
import { Toast } from './Toast'
import { api, prepareForm } from '../api'
import { Honeypot } from './Honeypot'
import { useContent } from '../content'
import { emailLink } from '../lib/email'
import { CopyEmail } from './CopyEmail'
export default function Contact() {
  const { site, sections } = useContent()
  const sec = sections.find(s => s.id === 'contact')
  const [status, setStatus] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')
  const [err, setErr] = useState('')
  const [toast, setToast] = useState(false)
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, v = new FormData(form)
    setStatus('sending')
    try {
      await api.send({ name: String(v.get('name')), email: String(v.get('email')), phone: String(v.get('phone')), company: String(v.get('company')), hp_field: String(v.get('hp_field') || ''), type: String(v.get('type')), message: String(v.get('message')) })
      setStatus('idle'); form.reset(); setToast(true)
    } catch (x) { setErr((x as Error).message); setStatus('err') }
  }
  const lines = [{ i: Phone, v: site.phone, href: `tel:${site.phone.replace(/\s/g, '')}` }, { i: MapPin, v: site.location, href: '' }]
  return (
    <section id="contact" className="py-20 sm:py-24">
      <div className="wrap">
        <Reveal>
          <div className="paper rounded-[32px] p-7 sm:p-12 lg:p-16">
            <h2 className="max-w-[16ch] text-[clamp(38px,7vw,92px)] font-semibold leading-[.96] tracking-[-.035em] [overflow-wrap:break-word]">{sec?.title} <span className="text-[var(--ink-accent)]">{sec?.highlight}</span></h2>
            <div className="mt-12 grid gap-12 lg:grid-cols-[.9fr_1.1fr] lg:gap-20">
              <div>
                <p className="max-w-sm text-[18px] leading-relaxed text-[var(--ink-soft)]">{sec?.sub}</p>
                <a {...emailLink(site.email)} className="mt-8 inline-flex min-h-[44px] items-center gap-2 break-all border-b-2 border-[var(--ink)] pb-1 text-[clamp(20px,2.4vw,30px)] font-semibold tracking-tight transition-colors hover:border-[var(--ink-accent)] hover:text-[var(--ink-accent)]">{site.email}<ArrowUpRight size={22} aria-hidden /></a>
                <div className="mt-2"><CopyEmail email={site.email} className="text-[var(--ink-soft)]" /></div>
                <ul className="mt-6 grid gap-3 text-[17px] text-[var(--ink-soft)]">{lines.map((x, k) => <li key={k} className="flex items-center gap-3"><x.i size={18} aria-hidden className="shrink-0 text-[var(--ink-accent)]" />{x.href ? <a href={x.href} className="underline-offset-4 hover:underline">{x.v}</a> : x.v}</li>)}</ul>
              </div>
              <form onFocus={() => { prepareForm().catch(() => {}) }} onSubmit={submit} className="relative grid gap-6">
                <Honeypot />
                <div className="grid gap-6 sm:grid-cols-2">
                  <label className="grid gap-1 text-[15px] text-[var(--ink-soft)]">Name<input className="paper-input" name="name" required autoComplete="name" /></label>
                  <label className="grid gap-1 text-[15px] text-[var(--ink-soft)]">Email<input className="paper-input" name="email" type="email" required autoComplete="email" /></label>
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                  <label className="grid gap-1 text-[15px] text-[var(--ink-soft)]">Phone (optional)<input className="paper-input" name="phone" type="tel" autoComplete="tel" /></label>
                  <label className="grid gap-1 text-[15px] text-[var(--ink-soft)]">Company<input className="paper-input" name="company" autoComplete="organization" /></label>
                </div>
                <label className="grid gap-1 text-[15px] text-[var(--ink-soft)]">Project type<select className="paper-input" name="type">{['Website', 'Web application', 'E-commerce', 'UI/UX design', 'Maintenance'].map(o => <option key={o}>{o}</option>)}</select></label>
                <label className="grid gap-1 text-[15px] text-[var(--ink-soft)]">Tell us about the project<textarea className="paper-input resize-y" name="message" rows={3} required /></label>
                <button className="inline-flex min-h-[56px] items-center justify-center gap-2 justify-self-start rounded-full bg-[var(--ink)] px-8 text-[16px] font-medium text-[var(--paper)] transition-colors duration-300 hover:bg-[var(--ink-accent)] disabled:opacity-60" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : <>Send message <Send size={17} aria-hidden /></>}</button>
                {status === 'err' && <p role="alert" className="text-[15px] font-medium text-[#b42318]">{err}</p>}
              </form>
            </div>
          </div>
        </Reveal>
      </div>
      <Toast show={toast} message="Thanks! We'll be in touch soon." onClose={() => setToast(false)} />
    </section>
  )
}
