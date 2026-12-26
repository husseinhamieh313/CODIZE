import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { useContent } from '../content'
import { assetUrl } from '../lib/assets'
export default function Navbar() {
  const { site, nav, hero, sections } = useContent()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 20)
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  // Scroll-spy: highlight the link for the section currently in view.
  useEffect(() => {
    const els = nav.map(n => n.href.startsWith('#') ? document.getElementById(n.href.slice(1)) : null).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActive('#' + e.target.id) }), { rootMargin: '-45% 0px -50% 0px' })
    els.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [nav, sections])
  // A nav link to "#services" hides itself when the "services" section is turned off in the
  // admin. Links with no matching section id (e.g. "#home") always show.
  const visible = nav.filter(n => {
    const id = n.href.startsWith('#') ? n.href.slice(1) : null
    const sec = id ? sections.find(s => s.id === id) : null
    return !sec || sec.enabled
  })
  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b pt-[env(safe-area-inset-top)] transition duration-300 ${scrolled || open ? 'border-brand-line bg-brand-bg/80 backdrop-blur-xl' : 'border-transparent'}`}>
      <div className="wrap flex h-[72px] items-center justify-between">
        <a href="#home" className="flex min-h-[44px] items-center gap-2.5 font-display text-lg font-semibold">
          <img src={assetUrl(site.logo)} alt={`${site.name} logo`} className="h-9 w-9 rounded-[10px]" />{site.name}
        </a>
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          {visible.map(n => (
            <a key={n.href} href={n.href} className={`group relative inline-flex min-h-[44px] items-center text-sm transition hover:text-brand-mint ${active === n.href ? 'text-brand-accent' : 'text-brand-muted'}`}>
              {n.label}
              <span className={`absolute bottom-2 left-0 h-0.5 rounded-full bg-duo-line transition-all duration-300 group-hover:w-full ${active === n.href ? 'w-full' : 'w-0'}`} />
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-4 md:flex">
          <a href="/admin" className="inline-flex min-h-[44px] items-center text-sm text-brand-muted transition hover:text-brand-mint">Admin</a>
          <a href="#contact" className="btn btn-primary !min-h-[42px] !py-2.5">{hero.primaryCta}</a>
        </div>
        <button className="grid h-11 w-11 place-items-center rounded-[10px] border border-brand-line md:hidden" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <div className={`overflow-hidden transition-[max-height] duration-500 md:hidden ${open ? 'max-h-[480px]' : 'max-h-0'}`}>
        {visible.map(n => <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block border-t border-brand-line px-5 py-3.5 text-brand-muted">{n.label}</a>)}
        <a href="/admin" onClick={() => setOpen(false)} className="block border-t border-brand-line px-5 py-3.5 text-brand-muted">Admin login</a>
        <a href="#contact" onClick={() => setOpen(false)} className="block border-t border-brand-line px-5 py-3.5 font-semibold text-brand-mint">{hero.primaryCta}</a>
      </div>
    </header>
  )
}
