/** Hand-drawn UI wireframes (SVG) used as project previews when no screenshot is uploaded. */
const V = [
  // dashboard
  <g key="a"><rect x="14" y="30" width="46" height="106" rx="6" className="fill-brand-mint/10" /><rect x="22" y="40" width="30" height="5" rx="2.5" className="fill-brand-mint/50" />{[56, 68, 80, 92].map(y => <rect key={y} x="22" y={y} width="24" height="4" rx="2" className="fill-white/15" />)}
    {[0, 1, 2].map(i => <rect key={i} x={70 + i * 62} y="30" width="54" height="30" rx="6" className="fill-white/[.07]" />)}
    <rect x="70" y="70" width="170" height="66" rx="8" className="fill-white/[.06]" />
    <path d="M78 124 L104 104 L128 114 L158 86 L186 98 L232 78" fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-brand-mint [stroke-dasharray:300] animate-[dash_3s_ease-in-out_infinite]" /></g>,
  // landing page
  <g key="b"><rect x="14" y="28" width="226" height="10" rx="5" className="fill-white/[.07]" /><rect x="30" y="56" width="110" height="10" rx="5" className="fill-white/70" /><rect x="30" y="74" width="80" height="10" rx="5" className="fill-brand-accent" /><rect x="30" y="96" width="120" height="4" rx="2" className="fill-white/20" /><rect x="30" y="106" width="96" height="4" rx="2" className="fill-white/20" /><rect x="30" y="120" width="44" height="14" rx="7" className="fill-brand-emerald" />
    <circle cx="190" cy="92" r="34" className="fill-brand-violet/25" /><circle cx="190" cy="92" r="20" className="fill-brand-violet/60 animate-pulse" /></g>,
  // store
  <g key="c"><rect x="14" y="28" width="226" height="10" rx="5" className="fill-white/[.07]" />{[0, 1, 2].map(i => <g key={i}><rect x={20 + i * 74} y="50" width="64" height="58" rx="8" className="fill-white/[.07]" /><circle cx={52 + i * 74} cy="76" r="14" className={i === 1 ? 'fill-brand-mint/50' : 'fill-brand-emerald/30'} /><rect x={24 + i * 74} y="116" width="40" height="5" rx="2.5" className="fill-white/40" /><rect x={24 + i * 74} y="127" width="22" height="5" rx="2.5" className="fill-brand-mint/70" /></g>)}</g>,
]
export function Mockup({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 254 148" className="absolute inset-0 top-7 h-[calc(100%-1.75rem)] w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {V[i % V.length]}
    </svg>
  )
}
