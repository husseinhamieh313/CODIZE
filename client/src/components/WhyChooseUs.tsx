import { Check } from 'lucide-react'
import { Section } from './Section'
import { Reveal, CountUp } from './Reveal'
import { useContent } from '../content'
export default function WhyChooseUs() {
  const { why, stats } = useContent()
  return (
    <Section id="why" className="bg-brand-surface/40">
      <div className="mt-10 grid items-start gap-12 lg:grid-cols-2">
        <ul className="grid gap-3.5">
          {why.map((w, i) => (
            <Reveal key={i} delay={i * 40}><li className="flex gap-3 rounded-xl border border-transparent p-2 text-brand-muted transition duration-300 hover:border-brand-line hover:bg-brand-surface/50"><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-mint/10 text-brand-mint"><Check size={14} /></span><span><b className="text-brand-text">{w.title}</b> — {w.detail}</span></li></Reveal>
          ))}
        </ul>
        <div className="grid grid-cols-2 gap-4">
          {stats.map((s, i) => (
            <Reveal key={i} delay={i * 60}>
              <div className="gborder group relative overflow-hidden rounded-2xl border border-brand-line bg-brand-surface/60 p-5 transition duration-300 hover:-translate-y-1">
                <span aria-hidden className={`absolute -right-14 -top-14 h-40 w-40 opacity-70 transition-opacity duration-500 group-hover:opacity-100 ${i % 3 ? 'bg-[radial-gradient(closest-side,rgba(139,92,246,0.45),transparent)]' : 'bg-[radial-gradient(closest-side,rgba(18,169,126,0.3),transparent)]'}`} />
                <div className="relative font-display text-4xl font-semibold"><span className="text-shimmer"><CountUp to={s.value} /></span><span className="text-brand-accent">{s.suffix}</span></div>
                <div className="mt-1 text-sm text-brand-muted">{s.label}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  )
}
