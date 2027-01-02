import { emailLink } from '../lib/email'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  LayoutDashboard, Settings, Sparkles, ListTree, Menu as MenuIcon, Briefcase, ThumbsUp, BarChart3, Cpu, GitBranch, FolderKanban,
  Layers, MessageSquareQuote, HelpCircle, Inbox, Lock, LogOut, ExternalLink, Star, Check, X, PanelBottom, ChevronDown, ArrowUp,
  ArrowDown, Trash2, Plus, Search, Undo2, Upload, ImageIcon, Mail, ChevronsUpDown,
} from 'lucide-react'
import { api, session, type Message, type TestimonialSubmission } from '../api'
import { assetUrl } from '../lib/assets'
import { withDefaults } from '../content'
import type { Content } from '../types'

/* ───────────────────────────── field definitions ───────────────────────────── */

type Kind = 'text' | 'area' | 'list' | 'number' | 'bool' | 'image' | 'readonly' | 'select'
interface F { name: string; label: string; kind?: Kind; hint?: string; options?: string[]; wide?: boolean }
type Row = Record<string, any>

const ICONS = ['app', 'bag', 'boxes', 'calendar', 'cart', 'chart', 'code', 'compass', 'cpu', 'dashboard', 'database', 'design', 'globe', 'mobile', 'palette', 'rocket', 'server', 'shield', 'wrench', 'zap']
const iconField = (hint = 'Shown next to the title'): F => ({ name: 'icon', label: 'Icon', kind: 'select', options: ICONS, hint })

const COMPANY: F[] = [{ name: 'name', label: 'Company name' }, { name: 'logo', label: 'Logo', kind: 'image', hint: 'Also used as the browser tab icon' }]
const CONTACT: F[] = [{ name: 'email', label: 'Email' }, { name: 'phone', label: 'Phone' }, { name: 'location', label: 'Location', wide: true }]
const SEO: F[] = [{ name: 'title', label: 'Page title', hint: 'Shown in the browser tab and Google results' }, { name: 'description', label: 'Description', kind: 'area', hint: 'One or two sentences for search results' }]
const SOCIAL: F[] = [{ name: 'label', label: 'Icon', kind: 'select', options: ['linkedin', 'github', 'twitter', 'instagram', 'tiktok', 'link'], hint: 'Use "link" for any other network' }, { name: 'title', label: 'Name' }, { name: 'url', label: 'Link', wide: true }]
const HERO_HEAD: F[] = [{ name: 'eyebrow', label: 'Small line above the headline' }, { name: 'title', label: 'Headline' }, { name: 'highlight', label: 'Highlighted part of the headline' }, { name: 'subtitle', label: 'Subtitle', kind: 'area' }]
const HERO_BTN: F[] = [{ name: 'primaryCta', label: 'Main button text' }, { name: 'secondaryCta', label: 'Second button text' }, { name: 'secondaryHref', label: 'Second button link', hint: 'For example #projects, #testimonials or #contact' }]
const HERO_TAGS: F[] = [{ name: 'tags', label: 'Tag line', kind: 'list', hint: 'Separate items with commas' }, { name: 'chips', label: 'Floating chips', kind: 'list', hint: 'Up to 2, separated by commas' }]
const FOOT_COLS: F[] = [
  { name: 'showNav', label: 'Show the menu column', kind: 'bool' }, { name: 'navTitle', label: 'Menu column title' },
  { name: 'showServices', label: 'Show the services column', kind: 'bool' }, { name: 'servicesTitle', label: 'Services column title' },
  { name: 'showContact', label: 'Show the contact column', kind: 'bool' }, { name: 'contactTitle', label: 'Contact column title' },
]
const FOOT_EXTRA: F[] = [{ name: 'extraTitle', label: 'Column title', hint: 'For example Legal or Resources. The column is hidden while it has no links.', wide: true }]
const FOOT_LINK: F[] = [{ name: 'label', label: 'Text' }, { name: 'url', label: 'Link', hint: '#contact, /privacy or https://…' }]
const FOOT_BOTTOM: F[] = [{ name: 'copyright', label: 'Copyright text', hint: 'Shown after "© year Company name."' }, { name: 'note', label: 'Extra line (optional)', hint: 'For example "Made in Beirut"' }]

interface ListCfg { title: string; noun: string; fields: F[]; fixed?: boolean; toggle?: string; itemTitle: (r: Row) => string; itemSub?: (r: Row) => string }
const snip = (s: string, n = 70) => (s && s.length > n ? s.slice(0, n).trimEnd() + '…' : s || '')
const SECTION_NAMES: Record<string, string> = { services: 'Services', why: 'Why choose us', tech: 'Technologies', process: 'Process', projects: 'Projects', about: 'About', testimonials: 'Testimonials', faq: 'FAQ', contact: 'Contact' }
const LISTS: Record<string, ListCfg> = {
  sections: { title: 'Sections', noun: 'section', fixed: true, toggle: 'enabled', itemTitle: r => SECTION_NAMES[r.id] || r.id, itemSub: r => `${r.enabled ? 'Visible' : 'Hidden'}. Heading: ${r.title}`, fields: [{ name: 'id', label: 'Section', kind: 'readonly' }, { name: 'eyebrow', label: 'Small label' }, { name: 'title', label: 'Title' }, { name: 'highlight', label: 'Highlighted part of the title' }, { name: 'sub', label: 'Subtitle', kind: 'area' }] },
  nav: { title: 'Menu links', noun: 'link', itemTitle: r => r.label, itemSub: r => r.href, fields: [{ name: 'label', label: 'Text' }, { name: 'href', label: 'Link', hint: '#services or https://…' }] },
  services: { title: 'Services', noun: 'service', itemTitle: r => r.title, itemSub: r => snip(r.description), fields: [{ name: 'title', label: 'Title' }, iconField(), { name: 'description', label: 'Description', kind: 'area' }] },
  why: { title: 'Reasons', noun: 'reason', itemTitle: r => r.title, itemSub: r => snip(r.detail), fields: [{ name: 'title', label: 'Title' }, { name: 'detail', label: 'Detail', kind: 'area' }] },
  stats: { title: 'Numbers', noun: 'number', itemTitle: r => `${r.value}${r.suffix} ${r.label}`, fields: [{ name: 'value', label: 'Value', kind: 'number' }, { name: 'suffix', label: 'Suffix', hint: 'For example +, % or /7' }, { name: 'label', label: 'Label', wide: true }] },
  tech: { title: 'Technology groups', noun: 'group', itemTitle: r => r.group, itemSub: r => (r.items || []).join(', '), fields: [{ name: 'group', label: 'Group name' }, { name: 'items', label: 'Technologies', kind: 'list', hint: 'Separate with commas' }] },
  process: { title: 'Steps', noun: 'step', itemTitle: r => r.title, itemSub: r => snip(r.description), fields: [{ name: 'title', label: 'Title' }, { name: 'description', label: 'Description', kind: 'area' }] },
  projects: { title: 'Projects', noun: 'project', itemTitle: r => r.name, itemSub: r => r.category, fields: [{ name: 'name', label: 'Name' }, { name: 'category', label: 'Category' }, { name: 'description', label: 'Description', kind: 'area' }, { name: 'tech', label: 'Technologies', kind: 'list', hint: 'Separate with commas' }, { name: 'url', label: 'Project link', wide: true }, { name: 'image', label: 'Project image', kind: 'image', hint: 'Optional. Without one, the icon below is used' }, iconField('Used when there is no image')] },
  pillars: { title: 'About points', noun: 'point', itemTitle: r => r.title, itemSub: r => snip(r.description), fields: [{ name: 'title', label: 'Title' }, iconField(), { name: 'description', label: 'Description', kind: 'area' }] },
  testimonials: { title: 'Testimonials', noun: 'testimonial', itemTitle: r => r.name, itemSub: r => snip(r.quote), fields: [{ name: 'name', label: 'Name' }, { name: 'position', label: 'Position' }, { name: 'company', label: 'Company' }, { name: 'quote', label: 'Quote', kind: 'area' }] },
  faq: { title: 'Questions', noun: 'question', itemTitle: r => r.q, itemSub: r => snip(r.a), fields: [{ name: 'q', label: 'Question', wide: true }, { name: 'a', label: 'Answer', kind: 'area' }] },
}

/* ───────────────────────────── navigation structure ───────────────────────────── */

interface NavItem { id: string; t: string; icon: typeof Settings; desc: string }
const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: 'Overview', items: [{ id: 'overview', t: 'Overview', icon: LayoutDashboard, desc: 'Your website at a glance' }] },
  { label: 'Inbox', items: [
    { id: 'messages', t: 'Messages', icon: Inbox, desc: 'Messages sent from the contact form' },
    { id: 'testimonial-requests', t: 'Testimonial requests', icon: Star, desc: 'Reviews visitors submitted, waiting for your approval' },
  ] },
  { label: 'Site', items: [
    { id: 'general', t: 'General', icon: Settings, desc: 'Company name, logo, contact details and search engine info' },
    { id: 'hero', t: 'Hero', icon: Sparkles, desc: 'The first thing visitors see at the top of the page' },
    { id: 'sections', t: 'Sections', icon: ListTree, desc: 'Choose which sections appear, their order and their headings' },
    { id: 'nav', t: 'Menu', icon: MenuIcon, desc: 'The links in the top menu' },
    { id: 'footer', t: 'Footer', icon: PanelBottom, desc: 'Everything at the bottom of every page' },
  ] },
  { label: 'Content', items: [
    { id: 'services', t: 'Services', icon: Briefcase, desc: 'What you offer' },
    { id: 'projects', t: 'Projects', icon: FolderKanban, desc: 'Your portfolio' },
    { id: 'testimonials', t: 'Testimonials', icon: MessageSquareQuote, desc: 'What clients say about you' },
    { id: 'faq', t: 'FAQ', icon: HelpCircle, desc: 'Common questions and answers' },
    { id: 'why', t: 'Why choose us', icon: ThumbsUp, desc: 'Reasons to work with you' },
    { id: 'stats', t: 'Numbers', icon: BarChart3, desc: 'The figures shown under the hero' },
    { id: 'tech', t: 'Technologies', icon: Cpu, desc: 'Tools and languages, grouped' },
    { id: 'process', t: 'Process', icon: GitBranch, desc: 'How a project runs from start to launch' },
    { id: 'pillars', t: 'About points', icon: Layers, desc: 'The highlights in the About section' },
  ] },
  { label: 'Account', items: [{ id: 'password', t: 'Password', icon: Lock, desc: 'Change the admin password' }] },
]
const FLAT_TABS = NAV_GROUPS.flatMap(g => g.items)
const keysFor = (tab: string): (keyof Content)[] => (tab === 'general' ? ['site', 'seo'] : tab === 'footer' ? ['footer', 'site'] : (LISTS[tab] || tab === 'hero') ? [tab as keyof Content] : [])

const DEMO_NOTE = 'Demo mode: there is no database. Changes are kept temporarily and are reset when the server restarts or redeploys.'
function useDemo() {
  const [demo, setDemo] = useState(false)
  useEffect(() => { api.health().then(h => setDemo(!!h.demo)).catch(() => {}) }, [])
  return demo
}
function clone<T>(v: T): T { return JSON.parse(JSON.stringify(v)) }

/* ───────────────────────────── building blocks ───────────────────────────── */

const ib = 'inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-brand-line bg-brand-bg px-3 text-sm text-brand-muted transition hover:border-brand-violet/60 hover:text-brand-text disabled:opacity-40'
const card = 'rounded-2xl border border-brand-line bg-brand-surface/50'

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-200 ${checked ? 'border-brand-mint/50 bg-brand-emerald' : 'border-brand-line bg-brand-bg'}`}>
      <span className={`absolute left-0 top-0.5 h-[18px] w-[18px] rounded-full bg-white transition-transform duration-200 ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
    </button>
  )
}
function ListInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const joined = value.join(', ')
  const [text, setText] = useState(joined)
  useEffect(() => setText(joined), [joined])
  return <input className="input" value={text} onChange={e => setText(e.target.value)} onBlur={() => onChange(text.split(',').map(s => s.trim()).filter(Boolean))} />
}
function ImageInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const pick = (file?: File) => {
    if (!file) return
    if (file.size > 3 * 1024 * 1024) return setErr('Image must be under 3 MB')
    setBusy(true); setErr('')
    const r = new FileReader()
    r.onload = async () => { try { onChange((await api.upload(String(r.result))).url) } catch (x) { setErr((x as Error).message) } setBusy(false) }
    r.readAsDataURL(file)
  }
  return (
    <div className="flex items-start gap-4">
      <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-brand-line bg-brand-bg text-brand-muted">
        {value ? <img src={assetUrl(value)} alt="" className="h-full w-full object-cover" /> : <ImageIcon size={22} />}
      </div>
      <div className="grid min-w-0 flex-1 gap-2">
        <input className="input" value={value ?? ''} placeholder="/uploads/… or https://…" onChange={e => onChange(e.target.value)} />
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className={`${ib} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-brand-mint`}><Upload size={15} />{busy ? 'Uploading…' : 'Upload image'}<input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy} onChange={e => pick(e.target.files?.[0])} /></label>
          {value && <button type="button" className="text-brand-muted transition hover:text-brand-text" onClick={() => onChange('')}>Remove</button>}
          <span className="text-red-300" role="alert">{err}</span>
        </div>
      </div>
    </div>
  )
}
const WIDE: Kind[] = ['area', 'list', 'image', 'readonly']
function Field({ f, value, onChange }: { f: F; value: any; onChange: (v: any) => void }) {
  if (f.kind === 'bool') return <div className="flex items-center gap-3 py-2 sm:self-end"><Switch checked={!!value} onChange={onChange} label={f.label} /><span className="text-sm">{f.label}</span></div>
  const wide = f.wide ?? (!!f.kind && WIDE.includes(f.kind))
  const Wrap = f.kind === 'image' ? 'div' : 'label'
  const opts = f.options && value && !f.options.includes(value) ? [value, ...f.options] : f.options
  return (
    <Wrap className={`grid content-start gap-1.5 ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="text-[13px] font-medium">{f.label}</span>
      {f.kind === 'area' ? <textarea className="input" rows={3} value={value ?? ''} onChange={e => onChange(e.target.value)} />
        : f.kind === 'list' ? <ListInput value={value ?? []} onChange={onChange} />
        : f.kind === 'image' ? <ImageInput value={value ?? ''} onChange={onChange} />
        : f.kind === 'select' ? <select className="input" value={value ?? ''} onChange={e => onChange(e.target.value)}>{(opts ?? []).map(o => <option key={o} value={o}>{o}</option>)}</select>
        : f.kind === 'readonly' ? <b className="text-sm capitalize text-brand-mint">{value}</b>
        : <input className="input" type={f.kind === 'number' ? 'number' : 'text'} value={value ?? ''} onChange={e => onChange(f.kind === 'number' ? Number(e.target.value) : e.target.value)} />}
      {f.hint && <span className="text-xs text-brand-muted">{f.hint}</span>}
    </Wrap>
  )
}
function FieldGrid({ obj, fields, onChange }: { obj: Row; fields: F[]; onChange: (v: Row) => void }) {
  return <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">{fields.map(f => <Field key={f.name} f={f} value={obj[f.name]} onChange={v => onChange({ ...obj, [f.name]: v })} />)}</div>
}
function Panel({ title, desc, children, className = '' }: { title: string; desc?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`${card} mb-5 ${className}`}>
      <header className="relative border-b border-brand-line px-6 py-4 after:absolute after:-bottom-px after:left-6 after:h-px after:w-14 after:bg-duo-line after:content-['']"><h2 className="font-display text-base font-semibold">{title}</h2>{desc && <p className="mt-0.5 text-sm text-brand-muted">{desc}</p>}</header>
      <div className="p-6">{children}</div>
    </section>
  )
}
function ObjPanel({ title, desc, obj, fields, onChange }: { title: string; desc?: string; obj: Row; fields: F[]; onChange: (v: Row) => void }) {
  return <Panel title={title} desc={desc}><FieldGrid obj={obj} fields={fields} onChange={onChange} /></Panel>
}

/** A list of items shown as collapsed rows (title + short summary). Click a row to edit it. */
function ListEditor({ items, cfg, onChange, fields = cfg.fields, noun = cfg.noun, itemTitle = cfg.itemTitle, itemSub = cfg.itemSub, fixed = cfg.fixed, toggle = cfg.toggle }: {
  items: Row[]; cfg: ListCfg; onChange: (v: Row[]) => void; fields?: F[]; noun?: string; itemTitle?: ListCfg['itemTitle']; itemSub?: ListCfg['itemSub']; fixed?: boolean; toggle?: string
}) {
  const [open, setOpen] = useState<Set<number>>(new Set())
  const [q, setQ] = useState(''), [armed, setArmed] = useState<number | null>(null)
  const filtering = q.trim() !== ''
  const set = (i: number, n: string, v: any) => onChange(items.map((r, j) => (j === i ? { ...r, [n]: v } : r)))
  const flip = (i: number) => setOpen(o => { const n = new Set(o); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= items.length) return; const c = [...items];[c[i], c[j]] = [c[j], c[i]]; onChange(c); setOpen(new Set([j])) }
  const remove = (i: number) => { onChange(items.filter((_, j) => j !== i)); setOpen(new Set()); setArmed(null) }
  const add = () => { onChange([...items, Object.fromEntries(fields.concat(toggle ? [{ name: toggle, label: '', kind: 'bool' as Kind }] : []).map(f => [f.name, f.kind === 'list' ? [] : f.kind === 'number' ? 0 : f.kind === 'bool' ? true : f.kind === 'select' ? f.options?.[0] ?? '' : '']))]); setOpen(new Set([items.length])); setQ('') }
  const rows = items.map((r, i) => ({ r, i, title: itemTitle(r) || '', sub: itemSub?.(r) || '' })).filter(x => !filtering || `${x.title} ${x.sub}`.toLowerCase().includes(q.trim().toLowerCase()))
  const shown = fields.filter(f => f.name !== toggle)
  const many = items.length > 6
  return (
    <div className="mb-5">
      {(many || items.length > 1) && (
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="text-sm text-brand-muted">{items.length} {noun}{items.length === 1 ? '' : 's'}</span>
          {many && <label className="relative ml-auto min-w-[180px] flex-1 sm:max-w-xs sm:flex-none"><span className="sr-only">Search</span><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" /><input className="input !py-2 pl-9" placeholder={`Search ${noun}s`} value={q} onChange={e => setQ(e.target.value)} /></label>}
          <button type="button" className={`${ib} ${many ? '' : 'ml-auto'}`} onClick={() => setOpen(open.size ? new Set() : new Set(items.map((_, i) => i)))}><ChevronsUpDown size={15} />{open.size ? 'Collapse all' : 'Expand all'}</button>
        </div>
      )}
      {!rows.length && <p className={`${card} px-5 py-8 text-center text-sm text-brand-muted`}>{filtering ? `No ${noun} matches “${q}”.` : `No ${noun}s yet. Add the first one below.`}</p>}
      {rows.map(({ r, i, title, sub }) => {
        const isOpen = open.has(i)
        return (
          <div key={i} className={`mb-2.5 overflow-hidden rounded-xl border bg-brand-surface/50 transition-colors duration-200 ${isOpen ? 'border-brand-violet/50 shadow-[inset_3px_0_0_#8b5cf6]' : 'border-brand-line hover:border-brand-violet/40'}`}>
            <div className="flex items-center gap-3 pr-4">
              <button type="button" aria-expanded={isOpen} aria-controls={`item-${i}`} onClick={() => flip(i)} className="flex min-h-[58px] min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md font-display text-xs font-semibold ${isOpen ? 'bg-violet-grad text-white' : 'bg-brand-mint/10 text-brand-mint'}`}>{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{title || `Untitled ${noun}`}</span>{sub && <span className="block truncate text-xs text-brand-muted">{sub}</span>}</span>
                <ChevronDown size={18} className={`shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-accent' : 'text-brand-muted'}`} />
              </button>
              {toggle && <Switch checked={!!r[toggle]} onChange={v => set(i, toggle, v)} label={`${title || noun} visible on website`} />}
            </div>
            {isOpen && (
              <div id={`item-${i}`} className="border-t border-brand-line p-5">
                <FieldGrid obj={r} fields={shown} onChange={v => onChange(items.map((x, j) => (j === i ? v : x)))} />
                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-brand-line pt-4">
                  <button type="button" className={ib} disabled={i === 0 || filtering} onClick={() => move(i, -1)}><ArrowUp size={15} />Move up</button>
                  <button type="button" className={ib} disabled={i === items.length - 1 || filtering} onClick={() => move(i, 1)}><ArrowDown size={15} />Move down</button>
                  {!fixed && <button type="button" onBlur={() => setArmed(null)} onClick={() => (armed === i ? remove(i) : setArmed(i))} className={`${ib} ml-auto ${armed === i ? '!border-red-400/60 !text-red-300' : ''}`}><Trash2 size={15} />{armed === i ? 'Click again to delete' : 'Delete'}</button>}
                </div>
              </div>
            )}
          </div>
        )
      })}
      {!fixed && <button type="button" onClick={add} className="mt-1 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-violet/40 text-sm text-brand-muted transition hover:border-brand-violet hover:bg-brand-violet/[.06] hover:text-brand-accent"><Plus size={16} />Add {noun}</button>}
    </div>
  )
}

/* ───────────────────────────── inbox ───────────────────────────── */

function Empty({ icon: Icon, title, text }: { icon: typeof Inbox; title: string; text: string }) {
  return <div className={`${card} grid place-items-center px-6 py-14 text-center`}><div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-brand-mint/10 text-brand-mint"><Icon size={20} /></div><p className="font-medium">{title}</p><p className="mt-1 max-w-xs text-sm text-brand-muted">{text}</p></div>
}
function Messages({ list, reload }: { list: Message[]; reload: () => void }) {
  const [armed, setArmed] = useState<number | null>(null)
  if (!list.length) return <Empty icon={Inbox} title="No messages yet" text="Messages sent from your contact form will show up here." />
  return <div>{list.map((m, i) => (
    <article key={m.id} className={`${card} mb-3 p-5`}>
      <div className="flex items-start gap-3">
        <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-display font-semibold ${i % 2 ? 'bg-brand-violet/20 text-brand-accent' : 'bg-brand-mint/10 text-brand-mint'}`}>{(m.name || '?').slice(0, 1).toUpperCase()}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3"><b>{m.name}</b><small className="text-brand-muted">{new Date(m.date).toLocaleString()}</small></div>
          <div className="mt-0.5 flex flex-wrap gap-x-4 text-sm"><a className="text-brand-mint hover:underline" {...emailLink(m.email)}>{m.email}</a>{m.phone && <a className="text-brand-mint hover:underline" href={`tel:${m.phone}`}>{m.phone}</a>}</div>
          <p className="mt-0.5 text-xs text-brand-muted">{m.company || 'No company'}, {m.type}</p>
        </div>
      </div>
      <p className="mt-4 whitespace-pre-wrap rounded-xl bg-brand-bg/60 p-4 text-sm leading-relaxed">{m.message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className={ib} {...emailLink(m.email, 'Your message to Codize')}><Mail size={15} />Reply by email</a>
        <button type="button" onBlur={() => setArmed(null)} className={`${ib} ${armed === m.id ? '!border-red-400/60 !text-red-300' : ''}`} onClick={async () => { if (armed !== m.id) return setArmed(m.id); await api.deleteMessage(m.id); setArmed(null); reload() }}><Trash2 size={15} />{armed === m.id ? 'Click again to delete' : 'Delete'}</button>
      </div>
    </article>))}</div>
}
function TestimonialRequests({ list, reload, onApproved }: { list: TestimonialSubmission[]; reload: () => void; onApproved: () => void }) {
  const [busy, setBusy] = useState<number | null>(null)
  if (!list.length) return <Empty icon={Star} title="No requests waiting" text="When a visitor submits a testimonial, you can approve or dismiss it here." />
  return <div>{list.map(t => (
    <article key={t.id} className={`${card} mb-3 p-5 shadow-[inset_3px_0_0_rgba(139,92,246,.7)]`}>
      <p className="leading-relaxed">“{t.quote}”</p>
      <p className="mt-2 text-sm text-brand-muted">{t.name}{t.position && `, ${t.position}`}{t.company && `, ${t.company}`}</p>
      <p className="text-xs text-brand-muted">{new Date(t.date).toLocaleString()}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button disabled={busy === t.id} className={`${ib} !border-brand-mint/40 !bg-brand-mint/10 !text-brand-mint hover:!bg-brand-mint/20`} onClick={async () => { setBusy(t.id); await api.approveTestimonial(t.id); setBusy(null); reload(); onApproved() }}><Check size={15} />Approve and publish</button>
        <button disabled={busy === t.id} className={ib} onClick={async () => { setBusy(t.id); await api.rejectTestimonial(t.id); setBusy(null); reload() }}><X size={15} />Dismiss</button>
      </div>
    </article>))}</div>
}

/* ───────────────────────────── login / password ───────────────────────────── */

function Password() {
  const [cur, setCur] = useState(''), [nw, setNw] = useState(''), [m, setM] = useState('')
  return (
    <form className={`${card} grid max-w-md gap-4 p-6`} onSubmit={async e => { e.preventDefault(); try { session.set((await api.password(cur, nw)).token); setM('Password changed. Other devices were signed out.'); setCur(''); setNw('') } catch (x) { setM((x as Error).message) } }}>
      <label className="grid gap-1.5 text-[13px] font-medium">Current password<input className="input" type="password" autoComplete="current-password" value={cur} onChange={e => setCur(e.target.value)} /></label>
      <label className="grid gap-1.5 text-[13px] font-medium">New password<input className="input" type="password" autoComplete="new-password" value={nw} onChange={e => setNw(e.target.value)} /><span className="text-xs font-normal text-brand-muted">At least 12 characters</span></label>
      <div className="flex items-center gap-3"><button className="btn btn-primary">Change password</button><span className="text-sm text-brand-mint" role="status">{m}</span></div>
    </form>
  )
}
function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const demo = useDemo()
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const r = await api.login(email, pw); session.set(r.token); onDone() }
    catch (x) { setErr((x as Error).message) }
    setBusy(false)
  }
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-4">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-[85%] -translate-y-[70%] rounded-full bg-brand-emerald/20 blur-[110px]" />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-[15%] -translate-y-[30%] rounded-full bg-brand-violet/25 blur-[110px]" />
      <form onSubmit={submit} className="relative w-full max-w-sm overflow-hidden rounded-xl border border-brand-line bg-brand-surface p-8">
        <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-duo-line" />
        <div className="mb-6 flex flex-col items-center text-center">
          <img src="/logo.png" alt="Codize logo" className="mb-4 h-14 w-14" />
          <h1 className="font-display text-xl font-semibold">Admin sign in</h1>
          <p className="mt-1 text-sm text-brand-muted">Manage your website's content</p>
          {demo && <p className="mt-3 rounded-lg border border-brand-line bg-brand-bg/60 px-3 py-2 text-xs text-brand-muted">{DEMO_NOTE}</p>}
        </div>
        <label className="mb-4 grid gap-1.5 text-xs text-brand-muted">Email
          <input className="input" type="email" placeholder="Enter your email" autoComplete="username" autoFocus required value={email} onChange={e => setEmail(e.target.value)} />
        </label>
        <label className="grid gap-1.5 text-xs text-brand-muted">Password
          <input className="input" type="password" placeholder="Enter your password" autoComplete="current-password" required value={pw} onChange={e => setPw(e.target.value)} />
        </label>
        {err && <p className="mt-3 text-sm text-red-300" role="alert">{err}</p>}
        <button className="btn btn-primary mt-5 w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <a href="/" className="mt-4 block text-center text-sm text-brand-muted hover:text-brand-mint">← Back to website</a>
      </form>
    </div>
  )
}

/* ───────────────────────────── overview ───────────────────────────── */

function Overview({ data, msgs, reqs, goTo, demo }: { data: Content; msgs: Message[]; reqs: TestimonialSubmission[]; goTo: (id: string) => void; demo: boolean }) {
  const todo = msgs.length + reqs.length
  const stats = [
    { label: 'Services', value: data.services.length, id: 'services' }, { label: 'Projects', value: data.projects.length, id: 'projects' },
    { label: 'Testimonials', value: data.testimonials.length, id: 'testimonials' }, { label: 'FAQ entries', value: data.faq.length, id: 'faq' },
  ]
  const quick = [{ id: 'hero', t: 'Edit the hero' }, { id: 'footer', t: 'Edit the footer' }, { id: 'general', t: 'Change contact details' }, { id: 'projects', t: 'Add a project' }, { id: 'sections', t: 'Show or hide sections' }]
  return (
    <div>
      <section className={`${card} relative mb-5 overflow-hidden p-6`}>
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-violet/25 blur-3xl" />
        <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-duo-line opacity-70" />
        <h2 className="font-display text-lg font-semibold">{todo ? 'You have things to review' : "You're all caught up"}</h2>
        <p className="mt-1 text-sm text-brand-muted">{todo ? 'New activity from your website is waiting in the inbox.' : 'No new messages or testimonial requests. Pick a section on the left to edit your site.'}</p>
        {todo > 0 && <div className="relative mt-4 flex flex-wrap gap-3">
          {msgs.length > 0 && <button className={`${ib} !border-brand-mint/40 !text-brand-mint`} onClick={() => goTo('messages')}><Inbox size={15} />{msgs.length} message{msgs.length === 1 ? '' : 's'}</button>}
          {reqs.length > 0 && <button className={`${ib} !border-brand-violet/60 !text-brand-accent`} onClick={() => goTo('testimonial-requests')}><Star size={15} />{reqs.length} testimonial request{reqs.length === 1 ? '' : 's'}</button>}
        </div>}
        {demo && <p className="mt-4 text-sm text-brand-accent">{DEMO_NOTE}</p>}
      </section>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => <button key={s.id} onClick={() => goTo(s.id)} className={`${card} relative overflow-hidden p-5 text-left transition duration-200 hover:border-brand-violet/60`}><span aria-hidden className={`pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full blur-2xl ${i % 2 ? 'bg-brand-violet/35' : 'bg-brand-emerald/25'}`} /><div className="font-display text-3xl font-semibold">{s.value}</div><div className="text-sm text-brand-muted">{s.label}</div></button>)}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Latest messages" className="min-w-0 !mb-0">
          {msgs.length ? <ul className="grid gap-1">{msgs.slice(0, 4).map(m => <li key={m.id} className="min-w-0"><button onClick={() => goTo('messages')} className="w-full rounded-lg px-2 py-2 text-left transition hover:bg-white/5"><span className="block truncate text-sm font-medium">{m.name}</span><span className="block truncate text-xs text-brand-muted">{m.message}</span></button></li>)}</ul> : <p className="text-sm text-brand-muted">No messages yet.</p>}
        </Panel>
        <Panel title="Quick actions" className="min-w-0 !mb-0">
          <ul className="grid gap-1">{quick.map(a => <li key={a.id + a.t}><button onClick={() => goTo(a.id)} className="w-full rounded-lg px-2 py-2.5 text-left text-sm transition hover:bg-white/5 hover:text-brand-mint">{a.t}</button></li>)}</ul>
        </Panel>
      </div>
    </div>
  )
}

/* ───────────────────────────── shell ───────────────────────────── */

function Sidebar({ tab, setTab, onLogout, mobile, badges, dirtyTabs }: { tab: string; setTab: (t: string) => void; onLogout: () => void; mobile?: boolean; badges: Record<string, number>; dirtyTabs: Set<string> }) {
  return (
    <div className={mobile ? '' : 'flex h-[calc(100vh-2rem)] flex-col'}>
      {!mobile && (
        <div className="flex items-center gap-2.5 px-2 pb-4">
          <img src="/logo.png" alt="" className="h-8 w-8 rounded-lg" />
          <div><div className="font-display text-sm font-semibold leading-tight">Codize</div><div className="text-xs leading-tight text-brand-muted">Admin</div></div>
        </div>
      )}
      <nav aria-label="Admin sections" className={mobile ? 'grid gap-4' : 'flex-1 space-y-4 overflow-y-auto pr-1'}>
        {(mobile ? NAV_GROUPS : NAV_GROUPS.filter(g => g.label !== 'Account')).map(g => (
          <div key={g.label}>
            {g.label !== 'Overview' && <p className="mb-1 px-3 text-xs font-medium text-brand-muted/80">{g.label}</p>}
            <div className="space-y-0.5">{g.items.map(({ id, t, icon: Icon }) => (
              <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
                className={`flex min-h-[38px] w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm transition ${tab === id ? 'bg-gradient-to-r from-brand-mint/[.12] to-brand-violet/25 text-brand-mint shadow-[inset_2px_0_0_#8b5cf6]' : 'text-brand-muted hover:bg-white/5 hover:text-brand-text'}`}>
                <Icon size={17} className="shrink-0" /><span className="flex-1">{t}</span>
                {dirtyTabs.has(id) && <span title="Unsaved changes" aria-label="Unsaved changes" className="h-2 w-2 rounded-full bg-amber-300" />}
                {!!badges[id] && <span className="grid min-w-[20px] place-items-center rounded-full bg-violet-grad px-1.5 text-xs font-semibold text-white">{badges[id]}</span>}
              </button>
            ))}</div>
          </div>
        ))}
      </nav>
      {!mobile && (
        <div className="space-y-0.5 border-t border-brand-line pt-3">
          <button onClick={() => setTab('password')} aria-current={tab === 'password' ? 'page' : undefined} className={`flex min-h-[38px] w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm transition ${tab === 'password' ? 'bg-gradient-to-r from-brand-mint/[.12] to-brand-violet/25 text-brand-mint shadow-[inset_2px_0_0_#8b5cf6]' : 'text-brand-muted hover:bg-white/5 hover:text-brand-text'}`}><Lock size={17} />Password</button>
          <a href="/" className="flex min-h-[38px] items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-brand-muted hover:bg-white/5 hover:text-brand-text"><ExternalLink size={17} />View site</a>
          <button onClick={onLogout} className="flex min-h-[38px] w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left text-sm text-brand-muted hover:bg-white/5 hover:text-brand-text"><LogOut size={17} />Log out</button>
        </div>
      )}
    </div>
  )
}

export default function Admin() {
  const [authed, setAuthed] = useState(false), [checked, setChecked] = useState(false)
  const [data, setData] = useState<Content | null>(null), [saved, setSaved] = useState<Content | null>(null)
  const [tab, setTab] = useState(() => { const h = window.location.hash.slice(1); return FLAT_TABS.some(t => t.id === h) ? h : 'overview' })
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null), [busy, setBusy] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [msgs, setMsgs] = useState<Message[]>([]), [reqs, setReqs] = useState<TestimonialSubmission[]>([])
  const demo = useDemo()

  const loadInbox = () => { api.messages().then(setMsgs).catch(() => {}); api.testimonialSubmissions().then(setReqs).catch(() => {}) }
  const boot = async () => {
    try { await api.messages(); const c = withDefaults(await api.content()); setData(c); setSaved(clone(c)); setAuthed(true); loadInbox() } catch { setAuthed(false) }
    setChecked(true)
  }
  useEffect(() => { boot() }, [])
  useEffect(() => { window.history.replaceState(null, '', '#' + tab) }, [tab])

  const dirtyKeys = useMemo(() => (data && saved ? (Object.keys(data) as (keyof Content)[]).filter(k => JSON.stringify(data[k]) !== JSON.stringify(saved[k])) : []), [data, saved])
  useEffect(() => {
    if (!dirtyKeys.length) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h)
  }, [dirtyKeys.length])

  if (!checked) return null
  if (!authed || !data || !saved) return <Login onDone={boot} />

  const upd = <K extends keyof Content>(k: K, v: Content[K]) => setData({ ...data, [k]: v })
  const keys = keysFor(tab)
  const dirty = keys.some(k => dirtyKeys.includes(k))
  const dirtyTabs = new Set(FLAT_TABS.filter(t => keysFor(t.id).some(k => dirtyKeys.includes(k))).map(t => t.id))
  const flash = (ok: boolean, text: string) => { setNote({ ok, text }); setTimeout(() => setNote(null), 3500) }
  const save = async () => {
    setBusy(true)
    try {
      for (const k of keys) await api.save(k, data[k])
      setSaved({ ...saved, ...Object.fromEntries(keys.map(k => [k, clone(data[k])])) } as Content)
      flash(true, 'Saved. Live on the website now.')
    } catch { flash(false, 'Save failed. You may need to log in again.') }
    setBusy(false)
  }
  const discard = () => { setData({ ...data, ...Object.fromEntries(keys.map(k => [k, clone(saved[k])])) } as Content); flash(true, 'Changes discarded.') }
  const refreshTestimonials = async () => { const c = await api.content(); if (c.testimonials) { setData(d => d && { ...d, testimonials: c.testimonials! }); setSaved(s => s && { ...s, testimonials: clone(c.testimonials!) }) } }
  const logout = () => { api.logout().catch(() => {}); session.clear(); setAuthed(false); setData(null); setSaved(null); setMsgs([]); setReqs([]) }
  const goTo = (id: string) => { setTab(id); setMobileNavOpen(false); window.scrollTo({ top: 0 }) }
  const current = FLAT_TABS.find(t => t.id === tab)!
  const group = NAV_GROUPS.find(g => g.items.some(i => i.id === tab))
  const editable = keys.length > 0
  const badges = { messages: msgs.length, 'testimonial-requests': reqs.length }
  const list = LISTS[tab]
  const siteOf = (v: Row) => upd('site', v as Content['site'])

  let body: ReactNode
  if (tab === 'overview') body = <Overview data={data} msgs={msgs} reqs={reqs} goTo={goTo} demo={demo} />
  else if (tab === 'messages') body = <Messages list={msgs} reload={loadInbox} />
  else if (tab === 'testimonial-requests') body = <TestimonialRequests list={reqs} reload={loadInbox} onApproved={refreshTestimonials} />
  else if (tab === 'password') body = <Password />
  else if (tab === 'general') body = (
    <>
      <ObjPanel title="Company" obj={data.site} fields={COMPANY} onChange={siteOf} />
      <ObjPanel title="Contact details" desc="Shown in the Contact section and in the footer." obj={data.site} fields={CONTACT} onChange={siteOf} />
      <ObjPanel title="Search engines" desc="How your site appears in Google and when shared." obj={data.seo} fields={SEO} onChange={v => upd('seo', v as Content['seo'])} />
    </>
  )
  else if (tab === 'hero') body = (
    <>
      <ObjPanel title="Headline" obj={data.hero} fields={HERO_HEAD} onChange={v => upd('hero', v as Content['hero'])} />
      <ObjPanel title="Buttons" obj={data.hero} fields={HERO_BTN} onChange={v => upd('hero', v as Content['hero'])} />
      <ObjPanel title="Tags and floating chips" obj={data.hero} fields={HERO_TAGS} onChange={v => upd('hero', v as Content['hero'])} />
    </>
  )
  else if (tab === 'footer') body = (
    <>
      <Panel title="About column" desc="The logo, description and social icons on the left. The company name and logo are in General.">
        <FieldGrid obj={data.site} fields={[{ name: 'blurb', label: 'Description', kind: 'area' }]} onChange={siteOf} />
      </Panel>
      <section className="mb-5">
        <h2 className="mb-1 font-display text-base font-semibold">Social links</h2>
        <p className="mb-3 text-sm text-brand-muted">Icons shown under the description.</p>
        <ListEditor cfg={{ title: 'Social links', noun: 'social link', fields: SOCIAL, itemTitle: r => r.title }} fields={SOCIAL} itemSub={r => r.url} items={data.site.social} onChange={v => upd('site', { ...data.site, social: v as Content['site']['social'] })} />
      </section>
      <Panel title="Link columns" desc="Turn a column off or rename its title. The links come from your Menu, Services and General pages.">
        <FieldGrid obj={data.footer} fields={FOOT_COLS} onChange={v => upd('footer', v as Content['footer'])} />
      </Panel>
      <Panel title="Your own column" desc="Add a column with any links you like, such as Privacy policy or Terms.">
        <FieldGrid obj={data.footer} fields={FOOT_EXTRA} onChange={v => upd('footer', v as Content['footer'])} />
        <div className="mt-5"><ListEditor cfg={{ title: 'Links', noun: 'link', fields: FOOT_LINK, itemTitle: r => r.label }} fields={FOOT_LINK} itemSub={r => r.url} items={data.footer.extraLinks} onChange={v => upd('footer', { ...data.footer, extraLinks: v as Content['footer']['extraLinks'] })} /></div>
      </Panel>
      <Panel title="Bottom bar"><FieldGrid obj={data.footer} fields={FOOT_BOTTOM} onChange={v => upd('footer', v as Content['footer'])} /></Panel>
    </>
  )
  else if (list) body = <ListEditor cfg={list} items={data[tab as keyof Content] as Row[]} onChange={v => upd(tab as keyof Content, v as never)} />
  else body = null

  const status = note ? <span className={`text-sm ${note.ok ? 'text-brand-mint' : 'text-red-300'}`} role="status">{note.text}</span>
    : dirty ? <span className="flex items-center gap-2 text-sm text-amber-200" role="status"><span className="h-2 w-2 rounded-full bg-amber-300" />Unsaved changes</span> : null

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-64 shrink-0 border-r border-brand-line bg-brand-surface/60 p-4 md:block">
        <div className="sticky top-4"><Sidebar tab={tab} setTab={goTo} onLogout={logout} badges={badges} dirtyTabs={dirtyTabs} /></div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-10 flex flex-wrap items-center after:absolute after:-bottom-px after:left-0 after:h-px after:w-full after:bg-duo-line after:opacity-60 after:content-[''] gap-x-3 gap-y-2 border-b border-brand-line bg-brand-bg/90 px-4 py-3 backdrop-blur md:px-8">
          <button className="grid h-10 w-10 place-items-center rounded-lg border border-brand-line md:hidden" onClick={() => setMobileNavOpen(v => !v)} aria-label="Menu" aria-expanded={mobileNavOpen}><MenuIcon size={18} /></button>
          <div className="min-w-0">
            {group && tab !== 'overview' && <p className="text-xs text-brand-muted">{group.label}</p>}
            <h1 className="font-display text-lg font-semibold leading-tight">{current.t}</h1>
          </div>
          {editable && (
            <div className="ml-auto flex items-center gap-3">
              {status}
              {dirty && <button className={ib} onClick={discard}><Undo2 size={15} />Discard</button>}
              <button className="btn btn-primary !min-h-[40px] !px-5 !py-2" onClick={save} disabled={!dirty || busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            </div>
          )}
          {!editable && <a href="/" className="ml-auto text-sm text-brand-muted hover:text-brand-mint md:hidden">View site</a>}
        </div>

        {mobileNavOpen && (
          <div className="border-b border-brand-line bg-brand-surface px-4 py-4 md:hidden">
            <Sidebar tab={tab} setTab={goTo} onLogout={logout} mobile badges={badges} dirtyTabs={dirtyTabs} />
            <button onClick={logout} className="mt-4 flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-brand-line px-3 text-sm text-brand-muted"><LogOut size={16} />Log out</button>
          </div>
        )}

        <main className="mx-auto max-w-4xl px-4 py-7 md:px-8">
          {tab !== 'overview' && <p className="mb-6 text-sm text-brand-muted">{current.desc}</p>}
          {body}
        </main>
      </div>
    </div>
  )
}
