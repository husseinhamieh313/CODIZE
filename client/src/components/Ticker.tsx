import { useContent } from '../content'
/** Huge outlined/solid words sliding past between the hero and the first section. */
export function Ticker() {
  const { services } = useContent()
  const words = services.length ? services.map(s => s.title) : ['Websites', 'Web apps', 'E-commerce', 'UI/UX']
  const row = [...words, ...words, ...words, ...words]
  return (
    <div aria-hidden className="pausable relative -mt-6 overflow-hidden border-y border-brand-line bg-brand-surface/30 py-5 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
      <div className="flex w-max animate-marquee items-center gap-10 whitespace-nowrap font-display text-[clamp(28px,5vw,56px)] font-bold uppercase tracking-tight [animation-duration:40s]">
        {row.map((w, i) => (
          <span key={i} className="flex items-center gap-10">
            <span className={i % 2 ? 'text-brand-mint/90' : 'text-transparent [-webkit-text-stroke:1px_rgba(126,232,196,.45)]'}>{w}</span>
            <svg width="28" height="28" viewBox="0 0 24 24" className={`shrink-0 animate-spin-slow ${i % 2 ? 'text-brand-violet' : 'text-brand-emerald'}`}><path fill="currentColor" d="M12 0l2.4 9.6L24 12l-9.6 2.4L12 24l-2.4-9.6L0 12l9.6-2.4z" /></svg>
          </span>
        ))}
      </div>
    </div>
  )
}
