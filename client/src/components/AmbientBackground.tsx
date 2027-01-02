/** Two large soft colour glows fixed behind the whole page. Plain gradients on purpose: the blurred, drifting
    version looked the same but made the browser redraw the full screen on every frame. */
export function AmbientBackground() {
  return <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(50vmax_50vmax_at_5%_55%,rgba(18,169,126,.08),transparent),radial-gradient(45vmax_45vmax_at_100%_80%,rgba(139,92,246,.12),transparent)]" />
}
