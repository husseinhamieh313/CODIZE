import { getSocialIcon } from './icons'
import { useContent } from '../content'
import { assetUrl } from '../lib/assets'
import { emailLink } from '../lib/email'
const isExternal = (u: string) => /^https?:\/\//i.test(u)
export default function Footer() {
  const { site, services, nav: allNav, sections, footer: f } = useContent()
  // Same rule as the top menu: a link to a section that is switched off is not shown.
  const nav = allNav.filter(n => { const sec = sections.find(s => '#' + s.id === n.href); return !sec || sec.enabled })
  const h = 'mb-3.5 text-sm font-semibold', l = 'inline-flex min-h-[44px] items-center text-sm text-brand-muted transition hover:text-brand-accent'
  const extra = f.extraLinks.filter(x => x.label)
  const cols = ['1.6fr', f.showNav && '1fr', f.showServices && '1fr', extra.length > 0 && '1fr', f.showContact && '1.2fr'].filter(Boolean).join(' ')
  return (
    <footer className="relative overflow-hidden border-t border-brand-line bg-[#04100b] pb-7 pt-16">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,#3ecfa0_30%,#8b5cf6_70%,transparent)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-10 select-none text-center font-display text-[clamp(90px,22vw,300px)] font-bold leading-none tracking-tight text-brand-mint/[.035]">{site.name}</div>
      <div className="wrap relative">
        <div className="grid gap-9 sm:grid-cols-2 lg:[grid-template-columns:var(--cols)]" style={{ '--cols': cols } as React.CSSProperties}>
          <div>
            <a href="#home" className="flex items-center gap-2.5 font-display text-lg font-semibold"><img src={assetUrl(site.logo)} alt={`${site.name} logo`} className="h-9 w-9 rounded-[10px]" />{site.name}</a>
            <p className="mt-3.5 max-w-xs text-sm text-brand-muted">{site.blurb}</p>
            <div className="mt-4 flex gap-2.5">{site.social.map(s => { const I = getSocialIcon(s.label, s.url); return <a key={s.title} href={s.url} target="_blank" rel="noopener noreferrer" title={s.title} aria-label={s.title} className="grid h-11 w-11 place-items-center rounded-[10px] border border-brand-line text-brand-muted transition hover:border-brand-violet hover:text-brand-accent"><I size={17} /></a> })}</div>
          </div>
          {f.showNav && <div><h4 className={h}>{f.navTitle}</h4><ul className="grid gap-0">{nav.map(n => <li key={n.href}><a className={l} href={n.href}>{n.label}</a></li>)}</ul></div>}
          {f.showServices && <div><h4 className={h}>{f.servicesTitle}</h4><ul className="grid gap-0">{services.map(s => <li key={s.title}><a className={l} href="#services">{s.title}</a></li>)}</ul></div>}
          {extra.length > 0 && <div><h4 className={h}>{f.extraTitle}</h4><ul className="grid gap-0">{extra.map((x, i) => <li key={i}><a className={l} href={x.url} {...(isExternal(x.url) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{x.label}</a></li>)}</ul></div>}
          {f.showContact && <div><h4 className={h}>{f.contactTitle}</h4><ul className="grid gap-2.5 text-sm text-brand-muted"><li><a className="transition hover:text-brand-accent" {...emailLink(site.email)}>{site.email}</a></li><li><a className="transition hover:text-brand-accent" href={`tel:${site.phone.replace(/\s/g, '')}`}>{site.phone}</a></li><li>{site.location}</li></ul></div>}
        </div>
        <div className="mt-11 flex flex-wrap justify-center gap-x-5 gap-y-1 border-t border-brand-line pt-5 text-center text-[13px] text-brand-muted"><span>© {new Date().getFullYear()} {site.name}. {f.copyright}</span>{f.note && <span>{f.note}</span>}</div>
      </div>
    </footer>
  )
}
