import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Check, Plus, Search } from 'lucide-react'
import { filterCatalog, loadToolCatalog, type CatalogItem } from '../lib/toolCatalog'
import { saveItemToLearningPlan } from '../lib/learningPlan'
import {
  SAVED_ITEM_TYPES,
  SAVED_TYPE_LABELS,
  isOnPlan,
  saveItemToPlan,
  type SavedItems,
} from '../lib/savedPlan'

const PER_GROUP = 8

interface FindToolToAddProps {
  savedItems: SavedItems
  onSaved: () => void
  childName?: string
  target?: 'child' | 'learning'
}

export default function FindToolToAdd({ childName, savedItems, onSaved, target = 'child' }: FindToolToAddProps) {
  const inputId = useId()
  const hintId = `${inputId}-hint`
  const listId = `${inputId}-results`
  const inputRef = useRef<HTMLInputElement>(null)
  const resultRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [query, setQuery] = useState('')
  const [catalog, setCatalog] = useState<CatalogItem[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [addingKey, setAddingKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    loadToolCatalog()
      .then((items) => {
        if (!cancelled) setCatalog(items)
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const matches = useMemo(
    () => (catalog ? filterCatalog(catalog, query) : []),
    [catalog, query],
  )

  const groups = useMemo(() => {
    return SAVED_ITEM_TYPES.map((type) => ({
      type,
      label: SAVED_TYPE_LABELS[type],
      items: matches.filter((item) => item.type === type).slice(0, PER_GROUP),
      hidden: matches.filter((item) => item.type === type).length > PER_GROUP,
    })).filter((group) => group.items.length > 0)
  }, [matches])

  const flat = groups.flatMap((group) => group.items)
  const showResults = query.trim().length > 0

  const add = async (item: CatalogItem) => {
    const key = `${item.type}:${item.id}`
    if (isOnPlan(savedItems, item) || addingKey) return
    setAddingKey(key)
    setError(null)
    try {
      const next = {
        type: item.type,
        id: item.id,
        title: item.title,
        route: item.route,
      }
      if (target === 'learning') await saveItemToLearningPlan(next)
      else await saveItemToPlan(childName || '', next)
      onSaved()
    } catch {
      setError('Could not add that tool. Please try again.')
    } finally {
      setAddingKey(null)
    }
  }

  const onResultKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      resultRefs.current[index + 1]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (index === 0) inputRef.current?.focus()
      else resultRefs.current[index - 1]?.focus()
    }
  }

  return (
    <div className="mb-4">
      <label htmlFor={inputId} className="block text-sm font-semibold text-charcoal mb-1">
        Find a tool to add
      </label>
      <p id={hintId} className="text-xs text-charcoal-70 mb-2">
        Search by name, such as breath, bedtime, or repair. One tap adds it to {target === 'learning' ? 'My Learning Plan' : `${childName}'s plan`}.
      </p>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-70" aria-hidden="true" />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' && flat.length > 0) {
              event.preventDefault()
              resultRefs.current[0]?.focus()
            }
          }}
          placeholder="Search tools"
          role="combobox"
          aria-expanded={showResults}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-describedby={hintId}
          className="w-full min-h-12 pl-10 pr-4 border border-hairline rounded-lg bg-white"
        />
      </div>

      {loadError && (
        <p className="text-sm text-[#B23A32] mt-2" role="alert">
          Tools could not be loaded. You can still save them from each tool page.
        </p>
      )}

      {showResults && catalog === null && !loadError && (
        <p className="text-sm text-charcoal-70 mt-3">Loading tools...</p>
      )}

      {showResults && catalog !== null && (
        <div id={listId} role="listbox" aria-label="Matching tools" className="mt-3 space-y-3">
          <p className="text-xs text-charcoal-70" aria-live="polite">
            {flat.length === 0 ? 'No tools match that search.' : `${matches.length} tool${matches.length === 1 ? '' : 's'} found.`}
          </p>
          {groups.map((group) => (
            <section key={group.type} aria-label={group.label}>
              <h4 className="text-xs font-semibold text-charcoal-70 uppercase mb-1">{group.label}</h4>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const index = flat.indexOf(item)
                  const onPlan = isOnPlan(savedItems, item)
                  const key = `${item.type}:${item.id}`
                  return (
                    <li key={key}>
                      <button
                        type="button"
                        ref={(node) => { resultRefs.current[index] = node }}
                        role="option"
                        aria-selected={onPlan}
                        onClick={() => add(item)}
                        onKeyDown={(event) => onResultKeyDown(event, index)}
                        disabled={onPlan || addingKey !== null}
                        className="w-full min-h-12 flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-hairline bg-white text-left hover:bg-sky-blue-bg disabled:opacity-70"
                        aria-label={onPlan ? `${item.title} is already on this plan` : `Add ${item.title} to this plan`}
                      >
                        <span>
                          <span className="block font-medium text-charcoal">{item.title}</span>
                          {item.category && <span className="block text-xs text-charcoal-70">{item.category}</span>}
                        </span>
                        {onPlan ? (
                          <span className="text-xs text-green-deep inline-flex items-center gap-1 shrink-0">
                            <Check className="w-3.5 h-3.5" aria-hidden="true" /> On this plan
                          </span>
                        ) : (
                          <span className="text-sm font-semibold text-slate-blue inline-flex items-center gap-1 shrink-0">
                            <Plus className="w-4 h-4" aria-hidden="true" /> {addingKey === key ? 'Adding...' : 'Add'}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
              {group.hidden && (
                <p className="text-xs text-charcoal-70 mt-1">More matches are hidden. Try a more specific word.</p>
              )}
            </section>
          ))}
          {error && <p className="text-sm text-[#B23A32]" role="alert">{error}</p>}
        </div>
      )}
    </div>
  )
}
