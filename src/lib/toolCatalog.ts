import { GROWTH_STEPS } from './growthSequence'
import { kidsVideos } from './kidsVideos'
import { groupByCategory, slugify, type Article } from './learning'
import { bySortOrder, fetchActivePrintables, fetchActiveVideos, videoPlacement } from './adminMedia'
import { printables } from './printables'
import { techniques } from './regulateMeTools'
import { DEFAULT_TRY_AGAIN_STEPS, parseTryAgainSections, type TryAgainSection } from './tryAgainSteps'
import type { SavedItemType } from './savedPlan'

const API_URL = import.meta.env.VITE_API_URL || ''

export interface CatalogItem {
  type: SavedItemType
  id: string
  title: string
  route: string
  category: string
  keywords: string
}

interface NamedContent {
  id: number
  title: string
  category?: string | null
  age_group?: string | null
  situation?: string | null
  active?: number
}

async function fetchJson(path: string): Promise<unknown> {
  const res = await fetch(`${API_URL}${path}`)
  if (!res.ok) throw new Error(path)
  return res.json()
}

function activeItems(data: unknown): NamedContent[] {
  if (!Array.isArray(data)) return []
  return data.filter((item): item is NamedContent => {
    if (!item || typeof item !== 'object') return false
    const row = item as NamedContent
    return typeof row.title === 'string' && row.active !== 0
  })
}

let catalogPromise: Promise<CatalogItem[]> | null = null

export function loadToolCatalog(): Promise<CatalogItem[]> {
  if (!catalogPromise) {
    catalogPromise = buildCatalog().catch((error) => {
      catalogPromise = null
      throw error
    })
  }
  return catalogPromise
}

async function buildCatalog(): Promise<CatalogItem[]> {
  const [cardsResult, scriptsResult, articlesResult, stepsResult] = await Promise.all([
    fetchJson('/api/content/first_aid_cards').catch(() => []),
    fetchJson('/api/content/scripts').catch(() => []),
    fetchJson('/api/content/articles').catch(() => []),
    fetchJson('/api/page-content/try_again_steps').catch(() => []),
  ])

  const items: CatalogItem[] = []

  for (const card of activeItems(cardsResult)) {
    items.push({
      type: 'firstAidCards',
      id: String(card.id),
      title: card.title,
      route: '/crisis',
      category: card.category || 'First Aid',
      keywords: `${card.age_group || ''} ${card.category || ''}`,
    })
  }

  for (const script of activeItems(scriptsResult)) {
    items.push({
      type: 'scripts',
      id: String(script.id),
      title: script.title,
      route: `/scripts#script-${script.id}`,
      category: script.category || 'Scripts',
      keywords: `${script.age_group || ''} ${script.situation || ''}`,
    })
  }

  const articles = Array.isArray(articlesResult) ? articlesResult as Article[] : []
  for (const category of groupByCategory(articles)) {
    for (const article of category.articles) {
      items.push({
        type: 'articles',
        id: String(article.id),
        title: article.title,
        route: `/learning/${category.slug}/${slugify(article.title)}`,
        category: category.name,
        keywords: `${article.summary || ''} ${article.age_group || ''}`,
      })
    }
  }

  items.push({
    type: 'tryAgain',
    id: 'try-again',
    title: 'Try Again Reset',
    route: '/try-again',
    category: 'Try Again Reset',
    keywords: 'try again reset repair mistake',
  })

  const liveSteps = Array.isArray(stepsResult) ? parseTryAgainSections(stepsResult as TryAgainSection[]) : []
  const steps = liveSteps.length > 0 ? liveSteps : DEFAULT_TRY_AGAIN_STEPS
  steps.forEach((step, index) => {
    items.push({
      type: 'tryAgain',
      id: `step-${index + 1}`,
      title: step.title,
      route: '/try-again',
      category: 'Try Again Reset',
      keywords: `${step.prompt} ${step.affirmation}`,
    })
  })

  for (const video of kidsVideos) {
    const slug = video.slug || slugify(video.title)
    items.push({
      type: 'regulationTools',
      id: slug,
      title: video.title,
      route: `/kids-regulation#${slug}`,
      category: 'Kids regulation tools',
      keywords: `${video.ageTag} ${video.description}`,
    })
  }

  for (const printable of printables) {
    items.push({
      type: 'printables',
      id: printable.id,
      title: printable.title,
      route: `/printables#printable-${printable.id}`,
      category: printable.category,
      keywords: `${printable.ageRange} ${printable.description}`,
    })
  }

  const [adminPrintables, adminVideos] = await Promise.all([
    fetchActivePrintables(),
    fetchActiveVideos(),
  ])

  for (const video of bySortOrder(adminVideos)) {
    if (videoPlacement(video.section) !== 'kids') continue
    const id = `admin-${video.id}`
    items.push({
      type: 'regulationTools',
      id,
      title: video.title,
      route: `/kids-regulation#${id}`,
      category: video.category || 'Kids regulation tools',
      keywords: `${video.age_group || ''} ${video.description || ''} ${video.creator_name || ''}`,
    })
  }

  for (const printable of bySortOrder(adminPrintables)) {
    const id = `admin-${printable.id}`
    items.push({
      type: 'printables',
      id,
      title: printable.title,
      route: `/printables#printable-${id}`,
      category: printable.category || 'Printables',
      keywords: `${printable.age_group || ''} ${printable.description || ''}`,
    })
  }

  for (const technique of techniques) {
    items.push({
      type: 'regulateMe',
      id: technique.id,
      title: technique.title,
      route: `/regulate-me?tool=${technique.id}`,
      category: 'Regulate Me Now',
      keywords: `${technique.duration} ${technique.description}`,
    })
  }

  items.push({
    type: 'growthSequence',
    id: 'growth-sequence',
    title: 'Your Healing Home Growth Sequence',
    route: '/dashboard#growth-sequence',
    category: 'Growth Sequence',
    keywords: 'calm think choose grow restore regulation before reason',
  })

  for (const step of GROWTH_STEPS) {
    items.push({
      type: 'growthSequence',
      id: `growth-${slugify(step.name)}`,
      title: step.name,
      route: '/dashboard#growth-sequence',
      category: 'Growth Sequence',
      keywords: step.line,
    })
  }

  return items
}

export function filterCatalog(items: CatalogItem[], query: string): CatalogItem[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  return items.filter((item) => {
    const haystack = `${item.title} ${item.category} ${item.keywords}`.toLowerCase()
    return words.every((word) => haystack.includes(word))
  })
}
