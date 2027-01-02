/** Where an "email us" link should go. Phones always have a mail app, so they get a normal mailto: link.
    On a computer mailto: silently does nothing unless a mail program is set up, so Gmail opens in a new tab instead. */
export function emailLink(to: string, subject = ''): { href: string; target?: string; rel?: string } {
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  if (touch) return { href: `mailto:${encodeURIComponent(to)}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}` }
  return { href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}${subject ? `&su=${encodeURIComponent(subject)}` : ''}`, target: '_blank', rel: 'noopener noreferrer' }
}
