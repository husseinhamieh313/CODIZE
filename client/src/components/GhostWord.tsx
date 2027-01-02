import { useEffect, useRef } from 'react'
/** Giant outlined word behind a section header that drifts sideways as you scroll through the section. */
export function GhostWord({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const upd = () => {
      const el = ref.current; if (!el) return
      const r = el.parentElement!.getBoundingClientRect()
      if (r.bottom < -100 || r.top > innerHeight + 100) return   // off screen: nothing to move
      const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight))   // -1..1 around centre
      el.style.transform = `translate3d(${p * -90}px, ${p * 40}px, 0)`
    }
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(upd) }
    upd(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-6 -z-0 overflow-hidden select-none">
      <div ref={ref} className="whitespace-nowrap text-right font-display text-[clamp(80px,17vw,260px)] font-bold uppercase leading-none tracking-tight text-transparent opacity-[.07] [-webkit-text-stroke:1.5px_#7ee8c4]">{text}</div>
    </div>
  )
}
