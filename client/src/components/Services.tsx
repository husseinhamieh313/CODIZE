import { Section } from './Section'
import { Reveal } from './Reveal'
import { TiltCard } from './TiltCard'
import { getIcon } from './icons'
import { useContent } from '../content'
/** Bento layout: the first service is a large feature tile with an animated browser preview; the
    rest tile around it, and a trailing card stretches to close the last row. */
export default function Services() {
  const { services } = useContent()
  const n = services.length, m = n - 1
  const lastSpan = m > 4 ? 4 - ((m - 5) % 4) : 1
  return (
    <Section id="services">
      <div className="mt-12 grid auto-rows-[minmax(190px,auto)] gap-4 sm:grid-cols-2 lg:grid-cols-4 [grid-auto-flow:dense]">
        {services.map((s, i) => { const Icon = getIcon(s.icon); const big = i === 0 && n > 2; const wide = i === n - 1 && i > 4; const v = i % 4 === 2 || i % 4 === 3
          return (
          <Reveal key={i} delay={i * 50} className={big ? 'sm:col-span-2 lg:row-span-2' : wide ? `sm:col-span-2 ${['', 'lg:col-span-1', 'lg:col-span-2', 'lg:col-span-3', 'lg:col-span-4'][lastSpan]}` : ''}>
            <TiltCard className="gborder flex h-full flex-col rounded-3xl border border-brand-line bg-gradient-to-br from-brand-surface via-brand-surface to-brand-bg p-7 hover:border-brand-mint/30">
              <span aria-hidden className={`pointer-events-none absolute -right-28 -top-28 h-72 w-72 opacity-70 transition-opacity duration-500 group-hover/tilt:opacity-100 ${v ? 'bg-[radial-gradient(closest-side,rgba(139,92,246,0.34),transparent)]' : 'bg-[radial-gradient(closest-side,rgba(18,169,126,0.3),transparent)]'}`} />
              <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-violet/80 to-transparent opacity-0 transition duration-500 group-hover/tilt:opacity-100" />
              <div className={`relative mb-6 grid h-14 w-14 place-items-center rounded-2xl ring-1 ring-white/20 transition duration-300 group-hover/tilt:-rotate-3 group-hover/tilt:scale-105 ${v ? 'bg-violet-grad text-white shadow-violet' : 'bg-brand-grad text-[#04140d] shadow-[0_10px_30px_-10px_rgba(18,169,126,.8)]'}`}><Icon size={26} strokeWidth={1.8} /></div>
              <h3 className={`relative mb-2 font-semibold tracking-tight ${big ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>{s.title}</h3>
              <p className={`relative text-brand-muted ${big ? 'max-w-sm text-base' : 'text-[15px]'}`}>{s.description}</p>
              {!big && <span aria-hidden className="relative mt-auto block pt-6"><i className="block h-px w-10 bg-duo-line transition-all duration-500 group-hover/tilt:w-full" /></span>}
              {big && (
                <div aria-hidden className="relative mt-8 flex-1 min-h-[170px] overflow-hidden rounded-2xl border border-brand-line bg-brand-bg/70">
                  <div className="flex items-center gap-1.5 border-b border-brand-line px-3 py-2"><i className="h-2 w-2 rounded-full bg-brand-mint/70" /><i className="h-2 w-2 rounded-full bg-brand-violet" /><i className="h-2 w-2 rounded-full bg-brand-moss" /><span className="ml-3 h-2.5 w-1/3 rounded-full bg-white/5" /></div>
                  <div className="grid grid-cols-[1fr_1.2fr] gap-4 p-4">
                    <div className="space-y-2.5"><i className="block h-3 w-4/5 rounded bg-white/70" /><i className="block h-3 w-3/5 rounded bg-brand-mint" /><i className="block h-2 w-full rounded bg-white/15" /><i className="block h-2 w-11/12 rounded bg-white/15" /><i className="mt-3 block h-6 w-20 rounded-full bg-brand-emerald" /></div>
                    <div className="grid grid-cols-3 items-end gap-2">{[40, 70, 52, 90, 62, 80].map((h, k) => <i key={k} className={`block origin-bottom animate-[rise_1.2s_ease-out_both] rounded-t bg-gradient-to-t ${k === 3 ? 'from-brand-violet/70 to-brand-accent' : 'from-brand-emerald/70 to-brand-mint/80'}`} style={{ height: h, animationDelay: `${k * 120}ms` }} />)}</div>
                  </div>
                </div>
              )}
            </TiltCard>
          </Reveal>) })}
      </div>
    </Section>
  )
}
