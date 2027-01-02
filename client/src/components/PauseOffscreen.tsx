import { useEffect, useRef, type ReactNode } from 'react'
/** Pauses every CSS animation inside it while it is off screen, so only what the visitor can see uses power. */
export function PauseOffscreen({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => el.classList.toggle('offscreen', !e.isIntersecting), { rootMargin: '100px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <div ref={ref}>{children}</div>
}
