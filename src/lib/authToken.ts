const API_URL = import.meta.env.VITE_API_URL || ''

const ACCESS_KEY = 'auth_token'
const REFRESH_KEY = 'refresh_token'

// Renew a stay-signed-in session when the access token is inside its last day,
// and also when it has already expired but the refresh token has not.
const RENEW_WITHIN_MS = 24 * 60 * 60 * 1000

export type RefreshOutcome =
  | { ok: true; token: string }
  | { ok: false; reason: 'invalid' | 'offline' | 'none' }

function readStore(store: Storage, key: string): string | null {
  try {
    return store.getItem(key)
  } catch {
    return null
  }
}

function writeStore(store: Storage, key: string, value: string): void {
  try {
    store.setItem(key, value)
  } catch {
    // Private mode can refuse storage. Sign-in still works for this page load.
  }
}

function removeStore(store: Storage, key: string): void {
  try {
    store.removeItem(key)
  } catch {
    // Ignore storage that is unavailable.
  }
}

/** Access token for this tab, whether it lives for the visit or on the device. */
export function getAuthToken(): string | null {
  return readStore(sessionStorage, ACCESS_KEY) || readStore(localStorage, ACCESS_KEY)
}

export function getRefreshToken(): string | null {
  return readStore(localStorage, REFRESH_KEY)
}

export function hasStoredSession(): boolean {
  return Boolean(getAuthToken() || getRefreshToken())
}

/**
 * Remembered sessions stay in localStorage, which an installed phone app keeps.
 * A session for a shared device stays in sessionStorage and ends when the
 * browser or home-screen app is closed.
 */
export function saveAuthSession(accessToken: string, refreshToken: string | null, remember: boolean): void {
  clearAuthSession()
  if (remember) {
    writeStore(localStorage, ACCESS_KEY, accessToken)
    if (refreshToken) writeStore(localStorage, REFRESH_KEY, refreshToken)
    return
  }
  writeStore(sessionStorage, ACCESS_KEY, accessToken)
}

export function clearAuthSession(): void {
  removeStore(localStorage, ACCESS_KEY)
  removeStore(localStorage, REFRESH_KEY)
  removeStore(sessionStorage, ACCESS_KEY)
  removeStore(sessionStorage, REFRESH_KEY)
}

function expiryMs(token: string): number | null {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
    const payload = JSON.parse(atob(padded)) as { exp?: unknown }
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

export function accessTokenExpired(token: string | null): boolean {
  if (!token) return true
  const exp = expiryMs(token)
  if (exp === null) return true
  return exp <= Date.now()
}

export function accessTokenNeedsRenewal(token: string | null): boolean {
  if (!token) return true
  const exp = expiryMs(token)
  if (exp === null) return true
  return exp - Date.now() <= RENEW_WITHIN_MS
}

let refreshInFlight: Promise<RefreshOutcome> | null = null

async function refreshOnce(): Promise<RefreshOutcome> {
  const refresh = getRefreshToken()
  if (!refresh) return { ok: false, reason: 'none' }
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ refresh_token: refresh }),
    })
    if (res.status === 401) {
      const access = getAuthToken()
      removeStore(localStorage, REFRESH_KEY)
      // Another open tab may have just renewed. Keep a still-valid access
      // token. A dead access token is cleared by the caller.
      if (access && !accessTokenExpired(access)) return { ok: true, token: access }
      clearAuthSession()
      return { ok: false, reason: 'invalid' }
    }
    if (!res.ok) return { ok: false, reason: 'offline' }
    const data = await res.json()
    if (typeof data.access_token !== 'string' || typeof data.refresh_token !== 'string') {
      return { ok: false, reason: 'offline' }
    }
    saveAuthSession(data.access_token, data.refresh_token, true)
    return { ok: true, token: data.access_token }
  } catch {
    return { ok: false, reason: 'offline' }
  }
}

/** One renewal at a time, so two tabs of this page do not rotate twice. */
export function refreshSession(): Promise<RefreshOutcome> {
  if (!getRefreshToken()) return Promise.resolve({ ok: false, reason: 'none' })
  if (!refreshInFlight) {
    refreshInFlight = refreshOnce().finally(() => {
      refreshInFlight = null
    })
  }
  return refreshInFlight
}
