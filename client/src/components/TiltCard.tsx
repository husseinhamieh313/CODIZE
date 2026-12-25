import { useRef, type ReactNode, type MouseEvent } from 'react'

/** Wraps a card with a cursor-following soft spotlight and a subtle 3D tilt (a few degrees).
    Both are driven by the same mousemove and reset smoothly on mouse leave. The tilt is skipped
    under prefers-reduced-motion; the spotlight remains. */
export function TiltCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left, y = e.clientY - r.top
    el.style.setProperty('--sx', `${x}px`)
    el.style.setProperty('--sy', `${y}px`)
    if (reduced) return
    const px = x / r.width - 0.5, py = y / r.height - 0.5
    el.style.transform = `perspective(900px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-4px)`
  }
  const onLeave = () => { if (ref.current) ref.current.style.transform = '' }

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      // One combined transition: an inline `transition` shorthand would override any
      // `transition-*` utility class passed via className, so everything animated lives here.
      style={{ transition: 'transform .35s cubic-bezier(.2,.7,.2,1), background-color .3s ease, border-color .3s ease' }}
      className={`group/tilt relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100"
        style={{ background: 'radial-gradient(260px circle at var(--sx,50%) var(--sy,50%), rgba(126,232,196,.12), transparent 70%)' }}
      />
      {children}
    </div>
  )
}
