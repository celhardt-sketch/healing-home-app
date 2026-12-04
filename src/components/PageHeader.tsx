import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'

export default function PageHeader({
  title,
  backTo,
  backLabel = 'Back',
  onBack,
  action,
  leading,
  titleAs = 'h1',
}: {
  title: ReactNode
  backTo?: string
  backLabel?: string
  onBack?: () => void
  action?: ReactNode
  leading?: ReactNode
  titleAs?: 'h1' | 'p'
}) {
  const backClass = 'inline-flex items-center justify-center min-h-11 min-w-11 shrink-0 text-ink hover:text-slate-blue'

  return (
    <header className="bg-white border-b border-hairline">
      <div className="container mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
        {leading ?? (onBack ? (
          <button type="button" onClick={onBack} aria-label={backLabel} className={backClass}>
            <ArrowLeft className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </button>
        ) : backTo ? (
          <Link to={backTo} aria-label={backLabel} className={backClass}>
            <ArrowLeft className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
          </Link>
        ) : null)}
        <img src="/logo.png" alt="The Healing Home Approach" className="h-14 w-auto shrink-0" />
        {titleAs === 'p' ? (
          <p className="th-h3 min-w-0 flex-1">{title}</p>
        ) : (
          <h1 className="th-h3 min-w-0 flex-1">{title}</h1>
        )}
        {action}
      </div>
    </header>
  )
}
