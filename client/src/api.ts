import type { Content } from './types'
import { API_BASE } from './lib/assets'
/** The admin session lives only in this browser tab and ends when the tab is closed (and after 8 hours on the server). */
export const session = {
  get: () => sessionStorage.getItem('tk') || '',
  set: (t: string) => sessionStorage.setItem('tk', t),
  clear: () => { sessionStorage.removeItem('tk'); localStorage.removeItem('tk') /* older versions kept it here */ },
}
async function req<T>(url: string, opts: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (auth) headers.Authorization = 'Bearer ' + session.get()
  let r: Response
  try { r = await fetch(API_BASE + url, { ...opts, headers }) } catch {
    throw Object.assign(new Error('Cannot reach the server. If it was idle, give it a minute to wake up, then try again.'), { status: 0 })
  }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(j.debug || j.error || 'Request failed'), { status: r.status, code: j.code })
  return j as T
}
/* Bot protection: public forms need a signed token from the server that is a few seconds old and works once. */
let form: { token: string; readyAt: number; expires: number } | null = null
export async function prepareForm() {
  if (form && form.expires > Date.now()) return form
  const r = await req<{ token: string; wait: number }>('/api/form-token')
  return (form = { token: r.token, readyAt: Date.now() + r.wait + 200, expires: Date.now() + 90 * 60 * 1000 })
}
async function sendForm(url: string, b: Record<string, string>, retry = true): Promise<unknown> {
  const f = await prepareForm()
  await new Promise(r => setTimeout(r, Math.max(0, f.readyAt - Date.now())))
  try { const res = await req(url, { method: 'POST', body: JSON.stringify({ ...b, formToken: f.token }) }); form = null; return res } catch (e) {
    if ((e as { code?: string }).code !== 'form_token' || !retry) throw e
    form = null
    return sendForm(url, b, false)
  }
}
export interface Message { id: number; name: string; email: string; phone: string; company: string; type: string; message: string; date: string }
export interface TestimonialSubmission { id: number; quote: string; name: string; position: string; company: string; date: string }
export const api = {
  health: () => req<{ ok: boolean; demo?: boolean }>('/api/health'),
  content: () => req<Partial<Content>>('/api/content'),
  send: (b: Record<string, string>) => sendForm('/api/contact', b),
  submitTestimonial: (b: Record<string, string>) => sendForm('/api/testimonials', b),
  login: (email: string, password: string) => req<{ token: string }>('/api/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  logout: () => req('/api/admin/logout', { method: 'POST' }, true),
  save: (key: string, value: unknown) => req('/api/admin/content/' + key, { method: 'PUT', body: JSON.stringify(value) }, true),
  upload: (data: string) => req<{ url: string }>('/api/admin/upload', { method: 'POST', body: JSON.stringify({ data }) }, true),
  password: (current: string, next: string) => req<{ token: string }>('/api/admin/password', { method: 'POST', body: JSON.stringify({ current, next }) }, true),
  messages: () => req<Message[]>('/api/admin/messages', {}, true),
  deleteMessage: (id: number) => req('/api/admin/messages/' + id, { method: 'DELETE' }, true),
  testimonialSubmissions: () => req<TestimonialSubmission[]>('/api/admin/testimonial-submissions', {}, true),
  approveTestimonial: (id: number) => req('/api/admin/testimonial-submissions/' + id + '/approve', { method: 'POST' }, true),
  rejectTestimonial: (id: number) => req('/api/admin/testimonial-submissions/' + id, { method: 'DELETE' }, true),
}
