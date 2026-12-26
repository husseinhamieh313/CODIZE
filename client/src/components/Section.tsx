import { Highlight } from './Squiggle'
import { GhostWord } from './GhostWord'
import type { CSSProperties, ReactNode } from 'react'
import { Reveal } from './Reveal'
import { useContent } from '../content'
/** Left-aligned header: a sentence-case kicker (not tracked caps) and a heading that only
    highlights a trailing clause, not a single word mid-sentence. */
export function Section({ id, className = '', children }: { id: string; className?: string; children: ReactNode }) {
  const all = useContent().sections
  const s = all.find(x => x.id === id)
  const num = String(all.filter(x => x.enabled !== false).findIndex(x => x.id === id) + 1).padStart(2, '0')
  return (
    <section id={id} className={`relative py-20 sm:py-24 ${className}`}>
      {s?.eyebrow && <GhostWord text={s.eyebrow} />}
      <div className="wrap relative">
        <Reveal>
          <div className="flex items-center gap-4">
            <span className="font-mono text-xs text-brand-mint/70">{num}</span>
            <span className="h-px w-12 bg-gradient-to-r from-brand-mint via-brand-violet to-transparent" />
            <p className="kicker">{s?.eyebrow}</p>
          </div>
          <h2 className="mb-4 mt-2 max-w-2xl text-[clamp(26px,4vw,42px)] font-semibold leading-[1.15] tracking-tight">
            {(s?.title || '').split(' ').map((w, i) => <span key={i} className="w mr-[.25em]" style={{ ['--i' as string]: i } as CSSProperties}>{w}</span>)}
            {s?.highlight && <span className="w" style={{ ['--i' as string]: (s?.title || '').split(' ').length } as CSSProperties}><Highlight text={s.highlight} /></span>}
          </h2>
          {s?.sub && <p className="max-w-lg text-brand-muted">{s.sub}</p>}
        </Reveal>
        {children}
      </div>
    </section>
  )
}
