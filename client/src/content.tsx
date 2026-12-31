import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import { assetUrl } from './lib/assets'
import type { Content, FooterCfg } from './types'
/** Footer settings used until the admin saves its own (also covers a database created before the footer was editable). */
export const DEFAULT_FOOTER: FooterCfg = { navTitle: 'Navigate', servicesTitle: 'Services', contactTitle: 'Contact', showNav: true, showServices: true, showContact: true, extraTitle: '', extraLinks: [], copyright: 'All rights reserved.', note: '' }
export const withDefaults = (d: Partial<Content>): Content => ({ ...(d as Content), footer: { ...DEFAULT_FOOTER, ...(d.footer || {}) } })
const Ctx = createContext<Content | null>(null)
export const useContent = (): Content => { const c = useContext(Ctx); if (!c) throw new Error('Content not loaded'); return c }
/** All site content comes from the backend API (MongoDB). No static fallback content. */
export function ContentProvider({ children }: { children: ReactNode }) {
  const [c, setC] = useState<Content | null>(null)
  const [err, setErr] = useState(false)
  const [tries, setTries] = useState(0)
  // On free hosting the server and database can be asleep for up to a minute. Instead of showing an error
  // straight away, keep the loading animation up and retry every 4 seconds (about 2 minutes) before giving up.
  const load = (attempt = 0) => {
    setErr(false)
    api.content().then(d => { if (!d.site || !d.hero) throw new Error('empty'); setC(withDefaults(d)) }).catch(() => {
      if (attempt < 30) { setTries(attempt + 1); setTimeout(() => load(attempt + 1), 4000) } else setErr(true)
    })
  }
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (!c) return
    document.title = c.seo.title
    const meta = (sel: string, attr: string, val: string) => document.querySelector(sel)?.setAttribute(attr, val)
    meta('meta[name="description"]', 'content', c.seo.description); meta('meta[property="og:title"]', 'content', c.seo.title)
    meta('meta[property="og:description"]', 'content', c.seo.description); meta('link[rel="icon"]', 'href', assetUrl(c.site.logo))
  }, [c])
  if (err) return <div className="grid min-h-screen place-items-center px-6 text-center"><div><p className="mb-4 text-brand-muted">The site is temporarily unavailable.</p><button className="btn btn-primary" onClick={() => load()}>Retry</button></div></div>
  if (!c) return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-bg">
      <div className="relative grid h-16 w-16 place-items-center">
        <span className="absolute inset-0 animate-ping rounded-2xl bg-brand-mint/20" />
        <span className="absolute inset-0 animate-pulse rounded-2xl border border-brand-mint/40" />
        <img src="/logo.png" alt="" className="relative h-16 w-16 rounded-2xl" />
      </div>
      {tries >= 2 && <p className="mt-8 max-w-xs px-6 text-center text-sm text-brand-muted">Waking things up — this can take up to a minute on the first visit.</p>}
    </div>
  )
  return <Ctx.Provider value={c}><div className="animate-in">{children}</div></Ctx.Provider>
}
