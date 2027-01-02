import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
/** Small "copy address" button, for visitors who use something other than Gmail. */
export function CopyEmail({ email, className = '' }: { email: string; className?: string }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(email); setDone(true); setTimeout(() => setDone(false), 2000) } catch { window.prompt('Copy our email address:', email) }
  }
  return <button type="button" onClick={copy} className={`inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline ${className}`}>{done ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}<span aria-live="polite">{done ? 'Copied' : 'Copy address'}</span></button>
}
