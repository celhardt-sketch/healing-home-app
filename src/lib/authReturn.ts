const RETURN_KEY = 'thha_after_auth_path'

/** Remember an in-app invite page to open after sign-in or sign-up. */
export function rememberAuthReturn(path: string): void {
  if (/^\/invite\/[A-Za-z0-9_-]+$/.test(path)) {
    sessionStorage.setItem(RETURN_KEY, path)
  }
}

/** Read and clear a stored invite return path. Anything else goes to the dashboard. */
export function consumeAuthReturn(): string {
  const stored = sessionStorage.getItem(RETURN_KEY)
  sessionStorage.removeItem(RETURN_KEY)
  if (stored && /^\/invite\/[A-Za-z0-9_-]+$/.test(stored)) return stored
  return '/dashboard'
}
