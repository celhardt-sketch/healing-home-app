import {
  emptySavedItems,
  isSavedItemType,
  safeRoute,
  type SavedItem,
  type SavedItems,
  type SavedItemType,
} from './savedPlan'

import { getAuthToken } from './authToken'

const API_URL = import.meta.env.VITE_API_URL || ''

export interface LearningPlanItem {
  type: SavedItemType
  id: string
  title: string
  route: string
  note: string
}

function authToken(): string {
  return getAuthToken() || ''
}

export function toLearningItem(entry: unknown): LearningPlanItem | null {
  if (!entry || typeof entry !== 'object') return null
  const raw = entry as Record<string, unknown>
  const type = typeof raw.type === 'string' && isSavedItemType(raw.type) ? raw.type : null
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!type || !title) return null
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : title
  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 280) : ''
  return {
    type,
    id,
    title,
    route: safeRoute(typeof raw.route === 'string' ? raw.route : '', type),
    note,
  }
}

export async function getLearningPlan(): Promise<LearningPlanItem[]> {
  const res = await fetch(`${API_URL}/api/learning-plan`, {
    headers: { Authorization: `Bearer ${authToken()}` },
  })
  if (!res.ok) throw new Error('Could not load your learning plan')
  const data = await res.json()
  const items = Array.isArray(data?.items) ? data.items : []
  const out: LearningPlanItem[] = []
  for (const entry of items) {
    const item = toLearningItem(entry)
    if (!item) continue
    if (out.some((existing) => existing.type === item.type && existing.id === item.id)) continue
    out.push(item)
  }
  return out
}

async function putLearningPlan(items: LearningPlanItem[]): Promise<LearningPlanItem[]> {
  const res = await fetch(`${API_URL}/api/learning-plan`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken()}`,
    },
    body: JSON.stringify({ items }),
  })
  if (!res.ok) throw new Error('Could not save your learning plan')
  const data = await res.json()
  const saved = Array.isArray(data?.items) ? data.items : items
  return saved.map(toLearningItem).filter((item: LearningPlanItem | null): item is LearningPlanItem => Boolean(item))
}

export function learningHas(items: LearningPlanItem[], item: Pick<SavedItem, 'type' | 'id' | 'title'>): boolean {
  return items.some((existing) => existing.type === item.type && (existing.id === item.id || existing.title === item.title))
}

/** Reload first so a stale copy cannot wipe the rest of this private plan. */
export async function saveItemToLearningPlan(item: SavedItem): Promise<'saved' | 'duplicate'> {
  const clean = toLearningItem(item)
  if (!clean) throw new Error('Nothing to save')
  const items = await getLearningPlan()
  if (learningHas(items, clean)) return 'duplicate'
  await putLearningPlan([...items, { ...clean, note: '' }])
  return 'saved'
}

export async function removeLearningItem(item: Pick<LearningPlanItem, 'type' | 'id' | 'title'>): Promise<void> {
  const items = await getLearningPlan()
  await putLearningPlan(items.filter(
    (existing) => !(existing.type === item.type && (existing.id === item.id || existing.title === item.title)),
  ))
}

export async function updateLearningNote(item: LearningPlanItem, note: string): Promise<void> {
  const items = await getLearningPlan()
  const next = items.map((existing) => {
    if (existing.type === item.type && existing.id === item.id) {
      return { ...existing, note: note.trim().slice(0, 280) }
    }
    return existing
  })
  await putLearningPlan(next)
}

export function learningItemsToSaved(items: LearningPlanItem[]): SavedItems {
  const saved = emptySavedItems()
  for (const item of items) {
    saved[item.type].push({ type: item.type, id: item.id, title: item.title, route: item.route })
  }
  return saved
}
