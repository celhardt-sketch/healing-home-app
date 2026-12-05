import { Link, useLocation } from 'react-router-dom'
import { Home } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { hasStoredSession } from '../lib/authToken'
import { backHomeTarget, showBackHome } from '../lib/backHome'

/**
 * Labeled home control under the page header.
 * Signed-in caregivers go to the dashboard. Signed-out visitors go to the landing page.
 */
export default function BackToHome({ align = 'start' }: { align?: 'start' | 'center' }) {
  const { pathname } = useLocation()
  const { isAuthenticated } = useAuth()
  const signedIn = isAuthenticated || hasStoredSession()

  if (!showBackHome(pathname)) return null

  const { to, label } = backHomeTarget(pathname, signedIn)

  return (
    <div className={`print:hidden ${align === 'center' ? 'flex w-full justify-center px-4 pt-3' : 'container mx-auto px-4 pt-3'}`}>
      <Link
        to={to}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-blue bg-white px-4 text-base font-semibold text-slate-blue hover:bg-navy-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-blue"
      >
        <Home className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
        {label}
      </Link>
    </div>
  )
}
