const API_URL = import.meta.env.VITE_API_URL || ''

export interface AdminPrintableRow {
  id: number
  title: string
  description: string | null
  file_url: string | null
  file_type: string | null
  category: string | null
  age_group: string | null
  sort_order: number | null
  active: number | boolean | string | null
}

export interface AdminVideoRow {
  id: number
  title: string
  youtube_url: string | null
  file_url: string | null
  description: string | null
  creator_name: string | null
  section: string | null
  category: string | null
  age_group: string | null
  duration_seconds: number | null
  why_it_helps: string | null
  medically_reviewed_by: string | null
  sort_order: number | null
  active: number | boolean | string | null
}

export function isActiveFlag(value: unknown): boolean {
  return value === 1 || value === true || value === '1'
}

/** Same-origin paths and http(s) links only. Uploads live on the API host. */
export function mediaUrl(path: string | null | undefined): string {
  const value = (path || '').trim()
  if (!value) return ''
  if (value.startsWith('https://') || value.startsWith('http://')) return value
  if (value.startsWith('/api/uploads/')) return `${API_URL}${value}`
  if (value.startsWith('/') && !value.startsWith('//')) return value
  return ''
}

function youtubeId(raw: string | null | undefined): string | null {
  const value = (raw || '').trim()
  if (!value) return null
  try {
    const url = new URL(value)
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '')
    let id = ''
    if (host === 'youtu.be') {
      id = url.pathname.split('/').filter(Boolean)[0] || ''
    } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (url.pathname.startsWith('/embed/') || url.pathname.startsWith('/shorts/') || url.pathname.startsWith('/live/')) {
        id = url.pathname.split('/')[2] || ''
      } else {
        id = url.searchParams.get('v') || ''
      }
    }
    if (!id || !/^[\w-]{6,}$/.test(id)) return null
    return id
  } catch {
    return null
  }
}

export function youtubeEmbedUrl(raw: string | null | undefined): string | null {
  const id = youtubeId(raw)
  return id ? `https://www.youtube.com/embed/${id}` : null
}

export function youtubeWatchUrl(raw: string | null | undefined): string | null {
  const id = youtubeId(raw)
  return id ? `https://www.youtube.com/watch?v=${id}` : null
}

export function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds == null || Number.isNaN(Number(seconds)) || Number(seconds) <= 0) return null
  const mins = Math.max(1, Math.round(Number(seconds) / 60))
  return `${mins} min`
}

export type VideoPlacement = 'kids' | 'caregiver'

/** Blank section stays with the kids page so an unfinished row is not invisible. */
export function videoPlacement(section: string | null | undefined): VideoPlacement {
  if ((section || '').trim() === 'Caregiver Regulation') return 'caregiver'
  return 'kids'
}

const YOUNGER_FILTERS = new Set(['Ages 3\u20137', 'Ages 5\u201310'])

/**
 * Admin age groups are All Ages, Younger Kids, and Older Kids.
 * The kids page filters are finer, so All Ages stays in every filter,
 * Younger Kids stays with the two younger filters, and Older Kids stays with Ages 7+.
 */
export function adminVideoMatchesAge(ageGroup: string | null | undefined, filter: string): boolean {
  if (filter === 'All ages') return true
  const age = (ageGroup || '').trim() || 'All Ages'
  if (age === 'All Ages' || age === 'All ages') return true
  if (age === filter) return true
  if (age === 'Younger Kids' && YOUNGER_FILTERS.has(filter)) return true
  if (age === 'Older Kids' && filter === 'Ages 7+') return true
  return false
}

export function downloadLabel(fileType: string | null | undefined): string {
  const kind = (fileType || 'pdf').toLowerCase()
  if (kind === 'pdf') return 'Download PDF'
  if (kind === 'png' || kind === 'jpg' || kind === 'jpeg') return 'Download image'
  return 'Download'
}

export function bySortOrder<T extends { sort_order?: number | null; id: number }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id)
}

async function fetchTable<T extends { active?: unknown }>(table: 'printables' | 'videos'): Promise<T[]> {
  try {
    const res = await fetch(`${API_URL}/api/content/${table}?active_only=true`)
    if (!res.ok) return []
    const data: unknown = await res.json()
    if (!Array.isArray(data)) return []
    return data.filter((row) => row && typeof row === 'object' && isActiveFlag((row as { active?: unknown }).active)) as T[]
  } catch {
    return []
  }
}

export function fetchActivePrintables(): Promise<AdminPrintableRow[]> {
  return fetchTable<AdminPrintableRow>('printables')
}

export function fetchActiveVideos(): Promise<AdminVideoRow[]> {
  return fetchTable<AdminVideoRow>('videos')
}
