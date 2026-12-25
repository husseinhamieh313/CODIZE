/** Hand-drawn wavy underline that draws itself. Wrap the text in a relatively positioned span. */
export function Squiggle({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 12" preserveAspectRatio="none" className={`squiggle pointer-events-none absolute -bottom-2 left-0 h-3 w-full ${className}`}>
      <path d="M2 7 C 14 1, 24 11, 38 6 S 62 2, 76 7 S 102 11, 116 5 S 142 2, 156 7 S 184 10, 198 4" fill="none" stroke="#A78BFA" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

/** Renders highlighted text with the shimmer; the squiggle sits under the last word only, so it never stretches over a wrapped line. */
export function Highlight({ text }: { text: string }) {
  const w = (text || '').trim().split(' ')
  const last = w.pop() || ''
  return (
    <>
      {w.length > 0 && <span className="text-shimmer">{w.join(' ')} </span>}
      <span className="relative inline-block"><span className="text-shimmer">{last}</span><Squiggle /></span>
    </>
  )
}
