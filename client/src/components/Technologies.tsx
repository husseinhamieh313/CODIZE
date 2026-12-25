import { useState } from 'react'
import { Section } from './Section'
import { Reveal } from './Reveal'
import { TiltCard } from './TiltCard'
import { useContent } from '../content'

/** Maps a tech name to its simple-icons slug. Unknown names fall back to a letter badge. */
const SLUGS: Record<string, string> = {
  'tailwind css': 'tailwindcss', 'node.js': 'nodedotjs', 'next.js': 'nextdotjs', 'vue.js': 'vuedotjs', 'express': 'express',
  'html5': 'html5', 'css3': 'css3', 'sql server': 'microsoftsqlserver', 'ms sql': 'microsoftsqlserver', 'c#': 'csharp', '.net': 'dotnet',
  'php': 'php', 'laravel': 'laravel', 'figma': 'figma', 'vs code': 'visualstudiocode', 'postman': 'postman', 'firebase': 'firebase', 'azure': 'microsoftazure',
}
const slug = (n: string) => SLUGS[n.toLowerCase()] || n.toLowerCase().replace(/[^a-z0-9]/g, '')
const ICON = (s: string) => `https://cdn.jsdelivr.net/npm/simple-icons@9.21.0/icons/${s}.svg`

/** Official brand colours (very dark brands are lightened so they stay visible on the dark UI). */
const BRAND: Record<string, string> = {
  react: '61DAFB', typescript: '3F8CE0', javascript: 'F7DF1E', html5: 'E34F26', css3: '2D8FE0', tailwindcss: '06B6D4', nextdotjs: 'FFFFFF', vuedotjs: '4FC08D',
  nodedotjs: '5FA04E', express: 'E9F5EF', mysql: '4F9AD0', mongodb: '47A248', postgresql: '5B8DEE', microsoftsqlserver: 'E0413F', php: '8993D6', laravel: 'FF2D20',
  python: '4B8BBE', csharp: 'A179DC', dotnet: '8A6CF0', git: 'F05032', github: 'FFFFFF', docker: '2496ED', figma: 'F24E1E', visualstudiocode: '3BA0E8',
  postman: 'FF6C37', firebase: 'FFCA28', microsoftazure: '2E9BFF', redux: '9D7BDB', sass: 'CC6699', bootstrap: 'A07BE0', vite: '8F94FF', npm: 'E0403F',
  linux: 'FCC624', nginx: '1FB65A', redis: 'E04A3F', graphql: 'E10098', jira: '2684FF', amazonaws: 'FF9900', vercel: 'FFFFFF', netlify: '2DD4C7', wordpress: '3FA0D4',
  angular: 'E8383D', svelte: 'FF3E00', jquery: '3AA0E0', flutter: '54C5F8', dart: '2BB7F6', go: '00ADD8', rust: 'F26B3A', ruby: 'E0483F', rails: 'E0483F', mariadb: '3EA0C0', oracle: 'F24C43', supabase: '3ECF8E', cloudflare: 'F6821F', heroku: '9D7BDB', webpack: '8DD6F9', eslint: '8080F2', jenkins: 'E8553F', githubactions: '2088FF', gitlab: 'FC6D26', bitbucket: '2684FF', trello: '2D8AEF', slack: 'E01E5A', notion: 'FFFFFF',
  shopify: '7AB55C', stripe: '8A85FF', jest: 'E5384D', cypress: 'E9F5EF', mui: '3AA0FF', prisma: '5A67D8', sqlite: '4BA3D9', java: 'E76F00', kotlin: 'A97BFF', swift: 'FA7343',
}
const brandOf = (n: string) => '#' + (BRAND[slug(n)] || '7EE8C4')

function Logo({ name }: { name: string }) {
  const [bad, setBad] = useState(false)
  const c = brandOf(name)
  if (bad) return <span className="font-display text-2xl font-bold" style={{ color: c }}>{name.trim().charAt(0).toUpperCase()}</span>
  const url = ICON(slug(name))
  // The SVG is used as a mask and painted in the brand colour; a hidden <img> detects a failed load.
  return (
    <>
      <img src={url} alt="" onError={() => setBad(true)} className="pointer-events-none absolute h-0 w-0 opacity-0" />
      <span aria-hidden className="block h-8 w-8 transition duration-300 group-hover/tilt:scale-110" style={{ backgroundColor: c, WebkitMask: `url(${url}) center / contain no-repeat`, mask: `url(${url}) center / contain no-repeat` }} />
    </>
  )
}

export default function Technologies() {
  const { tech } = useContent()
  const [tab, setTab] = useState(0)
  const g = tech[Math.min(tab, tech.length - 1)]
  return (
    <Section id="tech">
      <div className="mt-10">
        <div role="tablist" aria-label="Technology categories" onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (tab + (e.key === 'ArrowRight' ? 1 : -1) + tech.length) % tech.length; setTab(n); (e.currentTarget.children[n] as HTMLElement).focus() } }} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-brand-line bg-brand-surface/60 p-1.5 backdrop-blur">
          {tech.map((t, i) => (
            <button key={t.group} role="tab" aria-selected={tab === i} tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)}
              className={`relative min-h-[44px] whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition duration-300 ${tab === i ? 'bg-brand-grad text-[#04140d] shadow-glow' : 'text-brand-muted hover:text-brand-text'}`}>
              {t.group}<span className={`ml-2 font-mono text-[11px] ${tab === i ? 'text-[#04140d]/60' : 'text-brand-accent/80'}`}>{t.items.length}</span>
            </button>
          ))}
        </div>

        {g && (
          <Reveal>
            <div key={g.group} className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {g.items.map((t, i) => (
                <div key={t} className="animate-rise" style={{ animationDelay: `${i * 70}ms` }}>
                  <TiltCard className="gborder group flex h-full items-center gap-4 rounded-2xl border border-brand-line bg-gradient-to-br from-brand-surface to-brand-surface/30 p-4 hover:border-brand-accent/50">
                    <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-brand-line bg-brand-bg/70 transition duration-300 group-hover/tilt:border-white/20">
                      <Logo name={t} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-display font-medium">{t}</span>
                      <span className="mt-0.5 block text-sm text-brand-muted">{g.group}</span>
                    </span>
                  </TiltCard>
                </div>
              ))}
            </div>
          </Reveal>
        )}
      </div>
    </Section>
  )
}
