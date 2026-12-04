import { getAuthToken } from './authToken'

const API_URL = import.meta.env.VITE_API_URL || ''

export const SAVED_ITEM_TYPES = [
  'firstAidCards',
  'scripts',
  'regulationTools',
  'articles',
  'printables',
  'tryAgain',
  'regulateMe',
  'growthSequence',
] as const

export type SavedItemType = (typeof SAVED_ITEM_TYPES)[number]

export const SAVED_TYPE_LABELS: Record<SavedItemType, string> = {
  firstAidCards: 'First Aid cards',
  scripts: 'Scripts',
  regulationTools: 'Kids regulation tools',
  articles: 'Learning articles',
  printables: 'Printables',
  tryAgain: 'Try Again Reset',
  regulateMe: 'Regulate Me Now',
  growthSequence: 'Growth Sequence',
}

export const DEFAULT_ROUTES: Record<SavedItemType, string> = {
  firstAidCards: '/crisis',
  scripts: '/scripts',
  regulationTools: '/kids-regulation',
  articles: '/learning',
  printables: '/printables',
  tryAgain: '/try-again',
  regulateMe: '/regulate-me',
  growthSequence: '/dashboard#growth-sequence',
}

/** A shortcut stored on a child's plan. Title and route only, never notes. */
export interface SavedItem {
  type: SavedItemType
  id: string
  title: string
  route: string
}

export type SavedItems = Record<SavedItemType, SavedItem[]>

export interface RegulationPlanRecord {
  id?: number
  child_name: string
  plan_data: Record<string, unknown>
  created_at?: string
  updated_at?: string
}

export function emptySavedItems(): SavedItems {
  return {
    firstAidCards: [],
    scripts: [],
    regulationTools: [],
    articles: [],
    printables: [],
    tryAgain: [],
    regulateMe: [],
    growthSequence: [],
  }
}

export function isSavedItemType(value: string): value is SavedItemType {
  return (SAVED_ITEM_TYPES as readonly string[]).includes(value)
}

/** In-app paths only, so a saved route cannot send someone off this site. */
export function safeRoute(route: string, type: SavedItemType): string {
  if (!route.startsWith('/') || route.startsWith('//') || route.includes('://') || route.includes('\\')) {
    return DEFAULT_ROUTES[type]
  }
  return route
}

export function toSavedItem(entry: unknown, type: SavedItemType): SavedItem | null {
  if (typeof entry === 'string') {
    const title = entry.trim()
    if (!title) return null
    return { type, id: title, title, route: DEFAULT_ROUTES[type] }
  }
  if (!entry || typeof entry !== 'object') return null
  const raw = entry as Record<string, unknown>
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!title) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : title
  const itemType = typeof raw.type === 'string' && isSavedItemType(raw.type) ? raw.type : type
  const route = safeRoute(typeof raw.route === 'string' ? raw.route : '', itemType)
  return { type: itemType, id, title, route }
}

export function normalizeSavedItems(raw: unknown): SavedItems {
  const out = emptySavedItems()
  if (!raw || typeof raw !== 'object') return out
  const obj = raw as Record<string, unknown>
  for (const type of SAVED_ITEM_TYPES) {
    const list = obj[type]
    if (!Array.isArray(list)) continue
    for (const entry of list) {
      const item = toSavedItem(entry, type)
      if (!item) continue
      if (out[type].some((existing) => existing.id === item.id || existing.title === item.title)) continue
      out[type].push(item)
    }
  }
  return out
}

function mergeSavedItems(raw: unknown, next: SavedItems): Record<string, unknown> {
  const base = raw && typeof raw === 'object' ? { ...(raw as Record<string, unknown>) } : {}
  for (const type of SAVED_ITEM_TYPES) {
    base[type] = next[type]
  }
  return base
}

export function hasAuthToken(): boolean {
  return Boolean(getAuthToken())
}

function token(): string {
  return getAuthToken() || ''
}

export async function listRegulationPlans(): Promise<RegulationPlanRecord[]> {
  if (!token()) return []
  const res = await fetch(`${API_URL}/api/regulation-plan/list`, {
    headers: { Authorization: `Bearer ${token()}` },
  })
  if (!res.ok) throw new Error('Could not load plans')
  const data = await res.json()
  return Array.isArray(data) ? data as RegulationPlanRecord[] : []
}

async function postPlan(plan: RegulationPlanRecord, saved: SavedItems): Promise<void> {
  const planData = { ...(plan.plan_data || {}) }
  planData.saved_items = mergeSavedItems(plan.plan_data?.saved_items, saved)
  const res = await fetch(`${API_URL}/api/regulation-plan/save`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token()}`,
    },
    body: JSON.stringify({ child_name: plan.child_name, plan_data: planData }),
  })
  if (!res.ok) throw new Error('Could not save')
}

export function isOnPlan(saved: SavedItems, item: Pick<SavedItem, 'type' | 'id' | 'title'>): boolean {
  return saved[item.type].some((existing) => existing.id === item.id || existing.title === item.title)
}

/** Reload the plan, then append one shortcut. A stale copy cannot overwrite the rest. */
export async function saveItemToPlan(childName: string, item: SavedItem): Promise<'saved' | 'duplicate'> {
  const clean = toSavedItem(item, item.type)
  if (!clean) throw new Error('Nothing to save')
  const plans = await listRegulationPlans()
  const plan = plans.find((entry) => entry.child_name === childName)
  if (!plan) throw new Error('Plan not found')
  const saved = normalizeSavedItems(plan.plan_data?.saved_items)
  if (isOnPlan(saved, clean)) return 'duplicate'
  saved[clean.type] = [...saved[clean.type], clean]
  await postPlan(plan, saved)
  return 'saved'
}

/** Reload the plan, then drop one shortcut. Chip sections stay as they are. */
export async function removeItemFromPlan(childName: string, item: SavedItem): Promise<void> {
  const plans = await listRegulationPlans()
  const plan = plans.find((entry) => entry.child_name === childName)
  if (!plan) throw new Error('Plan not found')
  const saved = normalizeSavedItems(plan.plan_data?.saved_items)
  saved[item.type] = saved[item.type].filter(
    (existing) => !(existing.id === item.id || existing.title === item.title),
  )
  await postPlan(plan, saved)
}
