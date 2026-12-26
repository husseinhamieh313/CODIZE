import { ArrowUpRight } from 'lucide-react'
import { Section } from './Section'
import { Reveal } from './Reveal'
import { Mockup } from './Mockup'
import { useContent } from '../content'
import { assetUrl } from '../lib/assets'
const TINTS = ['from-brand-emerald/35', 'from-brand-violet/35', 'from-brand-moss/80']
/** Compact project cards: a short preview on top, name, one-line summary, tech, link. */
export default function Projects() {
  const { projects } = useContent()
  return (
    <Section id="projects">
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p, i) => (
          <li key={i}>
            <Reveal delay={i * 60} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-brand-line bg-brand-surface transition duration-300 hover:-translate-y-1 hover:border-brand-violet/60">
                <a href={p.url || '#contact'} tabIndex={-1} aria-hidden className="block overflow-hidden border-b border-brand-line">
                  <div className={`relative flex h-44 items-center justify-center bg-gradient-to-br ${TINTS[i % 3]} to-brand-surface`}>
                    {p.image
                      ? <img src={assetUrl(p.image)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                      : <div className="w-[50%] transition-transform duration-500 group-hover:scale-105"><Mockup i={i} /></div>}
                  </div>
                </a>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-sm text-brand-accent">{p.category}</p>
                  <h3 className="mt-1 text-xl font-semibold tracking-tight">{p.name}</h3>
                  <p className="mt-2 line-clamp-2 text-[15px] text-brand-muted">{p.description}</p>
                  <ul className="mt-4 flex flex-wrap gap-1.5 text-[13px] text-brand-text/80">{p.tech.map(t => <li key={t} className="rounded-md border border-brand-line px-2 py-0.5">{t}</li>)}</ul>
                  <a href={p.url || '#contact'} className="group/l mt-auto inline-flex min-h-[44px] items-center gap-1.5 pt-3 text-[15px] font-medium text-brand-mint">
                    View project<ArrowUpRight size={16} aria-hidden className="transition-transform duration-300 group-hover/l:-translate-y-0.5 group-hover/l:translate-x-0.5" />
                  </a>
                </div>
              </article>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  )
}
