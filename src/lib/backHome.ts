const HIDDEN_EXACT = new Set([
  '/',
  '/dashboard',
  '/disclaimer',
  '/access-gate',
  '/forgot-password',
  '/reset-password',
])

const SHOWN_PREFIXES = [
  '/crisis',
  '/safety-resources',
  '/mandated-reporter-guide',
  '/privacy',
  '/terms',
  '/kids-regulation',
  '/try-again',
  '/regulate-me',
  '/caregiver-support',
  '/scripts',
  '/learning',
  '/growth-tracker',
  '/family-plan',
  '/learning-plan',
  '/printables',
  '/account',
  '/admin',
]

export function showBackHome(pathname: string): boolean {
  if (HIDDEN_EXACT.has(pathname) || pathname.startsWith('/invite/')) return false
  return SHOWN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

export function backHomeTarget(pathname: string, signedIn: boolean): { to: string; label: string } {
  const admin = pathname === '/admin' || pathname.startsWith('/admin/')
  return {
    to: signedIn ? '/dashboard' : '/',
    label: admin ? 'Back to App Home' : 'Back to Home',
  }
}
