/** Two very large, heavily blurred color blobs fixed behind the whole page, drifting slowly (30s+
    loops). Meant to be felt more than seen: it keeps the dark background from looking flat. Pure
    CSS transforms, no JS, and disabled under prefers-reduced-motion by the global rule. */
export function AmbientBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -left-1/4 top-1/4 h-[60vmax] w-[60vmax] animate-drift rounded-full bg-brand-emerald/[.07] blur-[140px]" />
      <div className="absolute -right-1/4 bottom-0 h-[50vmax] w-[50vmax] animate-drift rounded-full bg-brand-violet/[.12] blur-[140px] [animation-delay:-15s] [animation-direction:reverse]" />
    </div>
  )
}
