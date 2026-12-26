import { Section } from './Section'
import { Reveal } from './Reveal'
import { getIcon } from './icons'
import { useContent } from '../content'
export default function About() {
  const { pillars } = useContent()
  return (
    <Section id="about">
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {pillars.map((p, i) => { const I = getIcon(p.icon); return (
          <Reveal key={i} delay={i * 80}>
            <div className="gborder group h-full rounded-2xl border border-brand-line bg-brand-surface/40 p-5 transition duration-300 hover:-translate-y-1.5">
              <span className={`mb-4 grid h-11 w-11 place-items-center rounded-xl transition duration-300 group-hover:rotate-6 ${i % 2 ? 'bg-brand-violet/20 text-brand-accent group-hover:bg-violet-grad group-hover:text-white' : 'bg-brand-mint/10 text-brand-mint group-hover:bg-brand-grad group-hover:text-[#04140d]'}`}><I size={20} /></span>
              <div className="font-medium">{p.title}</div>
              <small className="text-brand-muted">{p.description}</small>
            </div>
          </Reveal>) })}
      </div>
    </Section>
  )
}
