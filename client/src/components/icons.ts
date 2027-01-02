import { createElement, forwardRef } from 'react'
import { Code2, AppWindow, ShoppingCart, PenTool, Server, Wrench, Sparkles, ShoppingBag, LayoutDashboard, Globe, BarChart3, CalendarCheck, Boxes, Rocket, Shield, Zap, Database, Smartphone, Palette, Compass, Cpu, Linkedin, Github, Twitter, Instagram, Link as LinkIcon, type LucideIcon, type LucideProps } from 'lucide-react'
/** Keys usable in the `icon` field (data files or admin dashboard). */
export const icons: Record<string, LucideIcon> = { code: Code2, app: AppWindow, cart: ShoppingCart, design: PenTool, server: Server, wrench: Wrench, bag: ShoppingBag, dashboard: LayoutDashboard, globe: Globe, chart: BarChart3, calendar: CalendarCheck, boxes: Boxes, rocket: Rocket, shield: Shield, zap: Zap, database: Database, mobile: Smartphone, palette: Palette, compass: Compass, cpu: Cpu }
export const getIcon = (n: string): LucideIcon => icons[n] || Sparkles
/** TikTok mark (simple-icons, CC0). lucide-react has no TikTok icon, so it is added here in the same shape. */
const TikTok = forwardRef<SVGSVGElement, LucideProps>(({ size = 24, color, strokeWidth: _w, absoluteStrokeWidth: _a, ...p }, ref) =>
  createElement('svg', { ref, width: size, height: size, viewBox: '0 0 24 24', fill: color || 'currentColor', 'aria-hidden': true, ...p }, createElement('path', { d: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' }))) as LucideIcon
TikTok.displayName = 'TikTok'
const social: Record<string, LucideIcon> = { linkedin: Linkedin, github: Github, twitter: Twitter, x: Twitter, instagram: Instagram, tiktok: TikTok }
const hosts: Record<string, string> = { 'linkedin.com': 'linkedin', 'github.com': 'github', 'twitter.com': 'twitter', 'x.com': 'x', 'instagram.com': 'instagram', 'tiktok.com': 'tiktok' }
/** The icon chosen in the admin; if that is the generic "link", the network is recognised from the address. */
export const getSocialIcon = (label: string, url = ''): LucideIcon => {
  const own = social[(label || '').toLowerCase()]
  if (own) return own
  const host = (url.match(/^https?:\/\/([^/:?#]+)/i)?.[1] || '').toLowerCase().split('.').slice(-2).join('.')
  return social[hosts[host]] || LinkIcon
}
