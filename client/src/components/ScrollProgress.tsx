import { useEffect, useRef } from 'react'
/** Thin gradient bar across the very top of the viewport, filling as the visitor scrolls down the page. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const upd = () => {
      raf = 0
      const h = document.documentElement, max = h.scrollHeight - h.clientHeight
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(upd) }
    upd(); window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [])
  return <div ref={ref} aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-duo-line" style={{ transform: 'scaleX(0)' }} />
}
