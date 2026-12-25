import { useEffect, useRef } from 'react'
import { useContent } from '../content'
import { Magnetic } from './MagneticButton'
import { CountUp } from './Reveal'
import { Highlight } from './Squiggle'
import { HeroGraphic } from './HeroGraphic'
export default function Hero() {
  const { site, hero, stats } = useContent()
  const orb1 = useRef<HTMLDivElement>(null)
  const art = useRef<HTMLDivElement>(null)
  // Gentle parallax on scroll; skipped under reduced motion.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const y = window.scrollY
        if (orb1.current) orb1.current.style.transform = `translate3d(0, ${y * 0.22}px, 0)`
        if (art.current) art.current.style.transform = `translate3d(0, ${y * 0.08}px, 0)`
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf) }
  }, [])
  const words = hero.title.split(' ')
  return (
    <section id="home" className="relative flex min-h-[100svh] flex-col overflow-hidden pt-[104px]">
      <div ref={orb1} aria-hidden className="pointer-events-none absolute -right-32 top-10 h-[560px] w-[560px] animate-float rounded-full bg-brand-emerald/20 blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute -left-24 bottom-10 h-[420px] w-[420px] animate-float rounded-full bg-brand-violet/20 blur-[120px] [animation-delay:-5s]" />
      <div className="wrap relative grid flex-1 items-center gap-6 pb-8 pt-2 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,.7fr)] lg:gap-4">
        <div className="relative z-10">
          <p className="mb-6 flex animate-in items-center gap-3 text-[15px] text-brand-muted"><span aria-hidden className="h-px w-10 bg-brand-accent" />{hero.eyebrow}</p>
          <h1 className="text-[clamp(36px,5.3vw,72px)] font-semibold leading-[.98] tracking-[-.035em] [overflow-wrap:break-word]">
            {words.map((w, i) => <span key={i} className="mr-[.22em] inline-block animate-rise" style={{ animationDelay: `${150 + i * 90}ms` }}>{w}</span>)}
            <span className="inline-block animate-rise" style={{ animationDelay: `${150 + words.length * 90}ms` }}><Highlight text={hero.highlight} /></span>
          </h1>
          <p className="mt-7 max-w-md animate-in text-[18px] leading-relaxed text-brand-muted [animation-delay:.7s]">{hero.subtitle}</p>
          <div className="mt-8 flex animate-in flex-col gap-3 sm:flex-row [animation-delay:.9s]">
            <Magnetic><a href="#contact" className="btn btn-primary">{hero.primaryCta}</a></Magnetic>
            <Magnetic><a href={hero.secondaryHref || '#projects'} className="btn btn-ghost">{hero.secondaryCta}</a></Magnetic>
          </div>
        </div>
        <div ref={art} className="animate-in lg:-mt-10 [animation-delay:.3s]">
          <HeroGraphic logo={site.logo} name={site.name} chips={hero.chips} />
        </div>
      </div>
      {stats.length > 0 && (
        <div className="relative border-t border-brand-line bg-brand-bg/40 backdrop-blur-sm">
          <dl className="wrap grid grid-cols-3 divide-x divide-brand-line">
            {stats.slice(0, 3).map((s, i) => (
              <div key={i} className="flex flex-col-reverse justify-end gap-2 px-3 py-4 first:pl-0 sm:px-8 sm:py-5">
                <dt className="text-[13px] text-brand-muted sm:text-sm">{s.label}</dt>
                <dd className="font-display text-[clamp(26px,3.6vw,44px)] font-semibold leading-none tracking-tight"><CountUp to={s.value} /><span className="text-brand-accent">{s.suffix}</span></dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}
