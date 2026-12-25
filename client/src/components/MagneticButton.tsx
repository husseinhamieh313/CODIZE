import { useRef, type ReactNode, type MouseEvent } from 'react'

/** Wraps a button/link so it drifts slightly toward the cursor on hover (capped at ~10px).
    Skipped entirely under prefers-reduced-motion. */
export function Magnetic({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced) return
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const clamp = (v: number) => Math.max(-10, Math.min(10, v))
    el.style.transform = `translate(${clamp((e.clientX - r.left - r.width / 2) * 0.3)}px, ${clamp((e.clientY - r.top - r.height / 2) * 0.3)}px)`
  }
  const onLeave = () => { if (ref.current) ref.current.style.transform = '' }
  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} style={{ transition: 'transform .25s cubic-bezier(.2,.7,.2,1)' }} className={`inline-block ${className}`}>
      {children}
    </div>
  )
}
