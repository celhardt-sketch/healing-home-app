import { useLocation } from 'react-router-dom'
import { Mail } from 'lucide-react'
import { techHelpMailto } from '../lib/support'

const linkClass =
  'inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-blue/40 bg-white px-4 text-sm font-semibold text-slate-blue hover:bg-navy-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-blue'

const note = 'For app problems only. If someone needs urgent help, call 911 or 988.'

/**
 * Calm email link for a broken app. Sits near the safety footer, and again
 * on Account, without replacing the 911 and 988 actions.
 */
export default function TechHelp({ variant = 'strip' }: { variant?: 'strip' | 'card' }) {
  const { pathname } = useLocation()
  const href = techHelpMailto(pathname)

  if (variant === 'card') {
    return (
      <section className="print:hidden bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
        <h3 className="font-bold text-charcoal flex items-center gap-2 mb-2">
          <Mail className="w-5 h-5 text-slate-blue" strokeWidth={2} aria-hidden="true" />
          Tech help
        </h3>
        <p className="text-sm text-charcoal-70 mb-4 leading-relaxed">
          Email us when something in the app is broken. This is for app problems, not crisis support.
          If someone is in danger, call 911 or 988.
        </p>
        <a href={href} className={linkClass}>
          <Mail className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          Tech help
        </a>
      </section>
    )
  }

  return (
    <div className="print:hidden border-t border-hairline bg-paper px-4 py-3">
      <div className="mx-auto flex max-w-4xl flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 text-sm leading-snug text-muted">{note}</p>
        <a href={href} className={linkClass}>
          <Mail className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          Tech help
        </a>
      </div>
    </div>
  )
}
