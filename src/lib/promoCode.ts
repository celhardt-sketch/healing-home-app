const API_URL = import.meta.env.VITE_API_URL || ''
const STORAGE_KEY = 'thha_promo_code'

export interface PromoCheck {
  valid: boolean
  code?: string
  plan?: string
  trial_days?: number
  message: string
}

export function normalizePromoInput(value: string): string {
  return value.trim().toUpperCase()
}

/** Remember ?promo= from a flyer link. Later pages keep the same code. */
export function rememberPromoFromSearch(search: string): void {
  const raw = new URLSearchParams(search).get('promo')
  if (raw === null) return
  const code = normalizePromoInput(raw)
  if (!code) return
  rememberPromoCode(code)
}

export function storedPromoCode(): string {
  try {
    return normalizePromoInput(localStorage.getItem(STORAGE_KEY) || '')
  } catch {
    return ''
  }
}

export function rememberPromoCode(code: string): void {
  const normalized = normalizePromoInput(code)
  if (!normalized) return
  try {
    localStorage.setItem(STORAGE_KEY, normalized)
  } catch {
    // Private mode can block storage. Checkout on this page can still send the code.
  }
}

export function clearStoredPromo(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage that is unavailable.
  }
}

export async function checkPromoCode(code: string, token?: string | null): Promise<PromoCheck> {
  const res = await fetch(`${API_URL}/api/promo?code=${encodeURIComponent(normalizePromoInput(code))}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) {
    return {
      valid: false,
      message: 'We could not check that code just now. Please try again in a moment.',
    }
  }
  const data = await res.json()
  return {
    valid: Boolean(data.valid),
    code: typeof data.code === 'string' ? data.code : undefined,
    plan: typeof data.plan === 'string' ? data.plan : undefined,
    trial_days: Number(data.trial_days) || undefined,
    message: typeof data.message === 'string' && data.message
      ? data.message
      : "We don't recognize that code. Check the letters and try again.",
  }
}
