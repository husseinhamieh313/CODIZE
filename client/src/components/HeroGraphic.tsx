import { assetUrl } from '../lib/assets'
/** Animated hero art: the logo sits inside counter-rotating SVG orbit rings with travelling
    nodes, a pulsing halo and a floating "terminal" card that types itself. Pure SVG/CSS. */
export function HeroGraphic({ logo, name, chips }: { logo: string; name: string; chips: string[] }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[540px]">
      {/* pulse halos */}
      <span aria-hidden className="absolute inset-[22%] animate-pulsering rounded-full border border-brand-mint/40" />
      <span aria-hidden className="absolute inset-[22%] animate-pulsering rounded-full border border-brand-mint/30 [animation-delay:1.5s]" />
      <div aria-hidden className="absolute inset-[18%] rounded-full bg-brand-emerald/25 blur-3xl" />
      <div aria-hidden className="absolute bottom-[8%] right-[6%] h-[46%] w-[46%] rounded-full bg-brand-violet/30 blur-3xl" />

      {/* outer ring */}
      <svg aria-hidden viewBox="0 0 400 400" className="absolute inset-0 h-full w-full animate-spin-slow">
        <defs>
          <linearGradient id="rg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7ee8c4" stopOpacity=".8" /><stop offset="1" stopColor="#8B5CF6" stopOpacity=".7" /></linearGradient>
        </defs>
        <circle cx="200" cy="200" r="190" fill="none" stroke="url(#rg1)" strokeWidth="1.2" strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx="200" cy="10" r="5" fill="#8B5CF6" /><circle cx="200" cy="10" r="11" fill="#8B5CF6" opacity=".25" />
        <circle cx="390" cy="200" r="3.5" fill="#12a97e" />
        <circle cx="66" cy="334" r="4" fill="#8B5CF6" opacity=".9" />
      </svg>
      {/* inner ring */}
      <svg aria-hidden viewBox="0 0 400 400" className="absolute inset-[9%] h-[82%] w-[82%] animate-spin-slower">
        <defs><linearGradient id="rg2" gradientUnits="userSpaceOnUse" x1="200" y1="10" x2="390" y2="200"><stop offset="0" stopColor="#7ee8c4" /><stop offset="1" stopColor="#8B5CF6" /></linearGradient></defs>
        <circle cx="200" cy="200" r="190" fill="none" stroke="#7ee8c4" strokeOpacity=".22" strokeWidth="1" />
        <path d="M200 10 A190 190 0 0 1 390 200" fill="none" stroke="url(#rg2)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="10" cy="200" r="4.5" fill="#3ecfa0" /><circle cx="10" cy="200" r="10" fill="#3ecfa0" opacity=".2" />
      </svg>

      {/* logo */}
      <img src={assetUrl(logo)} alt={`${name} brand mark`} className="absolute inset-[24%] h-[52%] w-[52%] animate-float rounded-[22%] object-cover shadow-glow ring-1 ring-brand-mint/30 [animation-duration:9s]" />

      {/* floating code card */}
      <div aria-hidden className="absolute -bottom-2 -left-2 hidden w-[58%] animate-float rounded-xl border border-brand-line bg-brand-surface/85 p-3 font-mono text-[10.5px] leading-5 shadow-glow backdrop-blur sm:block [animation-delay:-4s] [animation-duration:11s]">
        <div className="mb-2 flex gap-1.5"><i className="h-2 w-2 rounded-full bg-brand-mint/70" /><i className="h-2 w-2 rounded-full bg-brand-violet" /><i className="h-2 w-2 rounded-full bg-brand-moss" /></div>
        <div className="overflow-hidden whitespace-nowrap"><div className="animate-[type_2.4s_steps(24)_both] overflow-hidden"><span className="text-brand-muted">const</span> <span className="text-brand-mint">site</span> = <span className="text-brand-text">build</span>()</div></div>
        <div className="overflow-hidden whitespace-nowrap"><div className="animate-[type_2.4s_steps(24)_1.4s_both] overflow-hidden"><span className="text-brand-muted">await</span> <span className="text-brand-text">deploy</span>(<span className="text-brand-accent">'live'</span>)<span className="animate-blink text-brand-mint">▍</span></div></div>
      </div>

      <svg aria-hidden viewBox="0 0 120 120" className="absolute -left-1 top-[6%] hidden h-[26%] w-[26%] animate-spin-slow rounded-full bg-brand-surface/80 backdrop-blur sm:block [animation-duration:22s]">
        <defs><path id="circ" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" /></defs>
        <text fontSize="10.5" fill="#7ee8c4" fontFamily="Space Grotesk, sans-serif" fontWeight="600"><textPath href="#circ" textLength="268" lengthAdjust="spacing">CRAFTED WITH CARE • BUILT TO LAST • </textPath></text>
        <circle cx="60" cy="60" r="6" fill="#8B5CF6" />
      </svg>
      {chips[0] && <span className="absolute right-0 top-[8%] hidden animate-float rounded-full border border-brand-line bg-brand-surface/90 px-3.5 py-2 text-xs text-brand-mint backdrop-blur lg:block [animation-delay:-2s]">{chips[0]}</span>}
      {chips[1] && <span className="absolute right-[2%] top-[62%] hidden animate-float rounded-full border border-brand-violet/50 bg-brand-surface/90 px-3.5 py-2 text-xs text-brand-accent backdrop-blur lg:block [animation-delay:-7s]">{chips[1]}</span>}
    </div>
  )
}
