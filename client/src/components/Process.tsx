import { useEffect, useRef, useState } from 'react'
import { Section } from './Section'
import { Reveal } from './Reveal'
import { useContent } from '../content'
/** The connecting line draws itself in when scrolled into view (down on mobile, rightward on
    desktop). Own observer rather than Reveal, since Reveal animates opacity/translate and would
    fight this scale animation over the `transform` property. */
function DrawLine() {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      className={`absolute left-[28px] top-0 h-full w-0.5 origin-top bg-gradient-to-b from-brand-emerald to-transparent opacity-50 transition-transform duration-[1400ms] ease-out lg:left-[5%] lg:right-[5%] lg:top-7 lg:h-0.5 lg:w-auto lg:origin-left lg:bg-gradient-to-r lg:from-transparent lg:via-brand-emerald lg:to-transparent ${on ? 'scale-y-100 lg:scale-x-100' : 'scale-y-0 lg:scale-y-100 lg:scale-x-0'}`}
    />
  )
}

export default function Process() {
  const { process } = useContent()
  return (
    <Section id="process">
      <div className="relative mt-12 grid gap-8 lg:grid-cols-5 lg:gap-5">
        <DrawLine />
        {process.map((s, i) => (
          <Reveal key={i} delay={i * 90}>
            <div className="relative flex gap-5 lg:block lg:text-center">
              <div className="relative z-10 grid h-[58px] w-[58px] shrink-0 place-items-center rounded-full border-2 border-brand-accent/70 bg-brand-bg font-mono font-bold text-brand-accent shadow-[0_0_0_6px_#0a1712] transition duration-300 hover:scale-110 hover:shadow-[0_0_0_6px_#0a1712,0_0_30px_rgba(126,232,196,.45)] lg:mx-auto lg:mb-5"><span aria-hidden className="absolute inset-0 animate-pulsering rounded-full border border-brand-mint/50" style={{ animationDelay: `${i * 0.6}s` }} />{String(i + 1).padStart(2, '0')}</div>
              <div><h3 className="mb-1.5 text-lg font-semibold">{s.title}</h3><p className="text-sm text-brand-muted">{s.description}</p></div>
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
