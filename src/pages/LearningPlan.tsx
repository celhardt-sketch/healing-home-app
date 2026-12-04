import { useCallback, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, BookOpen, Download, FileText, Heart, RefreshCw, Shield, Wrench, CheckCircle,
} from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import DataNoticeGate from '../components/DataNoticeGate'
import FindToolToAdd from '../components/FindToolToAdd'
import {
  SAVED_ITEM_TYPES,
  SAVED_TYPE_LABELS,
  type SavedItemType,
} from '../lib/savedPlan'
import {
  getLearningPlan,
  learningItemsToSaved,
  removeLearningItem,
  saveItemToLearningPlan,
  updateLearningNote,
  type LearningPlanItem,
} from '../lib/learningPlan'

const ICONS: Record<SavedItemType, typeof Shield> = {
  firstAidCards: Shield,
  scripts: FileText,
  regulationTools: Wrench,
  articles: BookOpen,
  printables: Download,
  tryAgain: RefreshCw,
  regulateMe: Heart,
  growthSequence: CheckCircle,
}

export default function LearningPlan() {
  const [items, setItems] = useState<LearningPlanItem[]>([])
  const [loadError, setLoadError] = useState('')
  const [itemError, setItemError] = useState('')
  const [undo, setUndo] = useState<LearningPlanItem | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [noteStatus, setNoteStatus] = useState('')

  const load = useCallback(async () => {
    try {
      const next = await getLearningPlan()
      setItems(next)
      const draft: Record<string, string> = {}
      for (const item of next) draft[`${item.type}:${item.id}`] = item.note
      setNotes(draft)
      setLoadError('')
    } catch {
      setLoadError('Could not load your learning plan. Please try again.')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getLearningPlan()
      .then((next) => {
        if (cancelled) return
        setItems(next)
        const draft: Record<string, string> = {}
        for (const item of next) draft[`${item.type}:${item.id}`] = item.note
        setNotes(draft)
      })
      .catch(() => {
        if (!cancelled) setLoadError('Could not load your learning plan. Please try again.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const remove = async (item: LearningPlanItem) => {
    setItemError('')
    try {
      await removeLearningItem(item)
      setUndo(item)
      await load()
    } catch {
      setItemError('Could not remove that. Please try again.')
    }
  }

  const undoRemove = async () => {
    if (!undo) return
    setItemError('')
    try {
      await saveItemToLearningPlan(undo)
      if (undo.note) await updateLearningNote(undo, undo.note)
      setUndo(null)
      await load()
    } catch {
      setItemError('Could not put that back. Please try again.')
    }
  }

  const saveNote = async (item: LearningPlanItem) => {
    const key = `${item.type}:${item.id}`
    setItemError('')
    setNoteStatus('')
    try {
      await updateLearningNote(item, notes[key] || '')
      setNoteStatus(`Note saved for ${item.title}.`)
      await load()
    } catch {
      setItemError('Could not save that note. Please try again.')
    }
  }

  return (
    <div className="page-shell">
      <div className="bg-white border-b border-hairline">
        <div className="container mx-auto px-4 py-4 flex items-center gap-3">
          <Link to="/dashboard" aria-label="Back to dashboard" className="text-charcoal hover:text-slate-blue">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <img src="/logo.png" alt="The Healing Home Approach" className="h-14 w-auto shrink-0" />
          <h1 className="text-xl font-bold font-heading text-charcoal flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-healing-purple" aria-hidden="true" />
            My Learning Plan
          </h1>
        </div>
      </div>

      <main id="main-content" tabIndex={-1} className="flex-1 container mx-auto px-4 py-8 max-w-3xl">
        <DataNoticeGate featureKey="learning_plan" title="My Learning Plan">
          <p className="text-sm text-charcoal-80 leading-relaxed text-center mb-6">
            A private list of articles, scripts, videos, printables, and regulation tools you want to come back to for yourself. A co-caregiver cannot see this page.
          </p>

          {loadError && <p className="text-sm text-[#B23A32] mb-4" role="alert">{loadError}</p>}

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <FindToolToAdd
              target="learning"
              savedItems={learningItemsToSaved(items)}
              onSaved={() => { setUndo(null); void load() }}
            />

            {undo && (
              <div className="mb-3 flex flex-wrap items-center gap-2 bg-sky-blue-bg border border-sky-blue/30 rounded-lg px-3 py-2" role="status">
                <p className="text-sm text-charcoal">Removed {undo.title}.</p>
                <button type="button" onClick={() => { void undoRemove() }} className="btn-secondary px-4">Undo</button>
                <button type="button" onClick={() => setUndo(null)} className="btn-secondary px-4">Dismiss</button>
              </div>
            )}
            {itemError && <p className="text-sm text-[#B23A32] mb-3" role="alert">{itemError}</p>}
            {noteStatus && <p className="text-sm text-growth-green-ink mb-3" role="status">{noteStatus}</p>}

            {items.length === 0 ? (
              <p className="text-sm text-charcoal-70">
                Nothing saved yet. Search above, or use Save to a plan on a tool and choose My Learning Plan.
              </p>
            ) : (
              SAVED_ITEM_TYPES.map((type) => {
                const group = items.filter((item) => item.type === type)
                if (group.length === 0) return null
                const Icon = ICONS[type]
                return (
                  <div key={type} className="mb-5">
                    <h2 className="text-xs font-semibold text-charcoal-70 uppercase mb-2 flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-slate-blue" aria-hidden="true" />
                      {SAVED_TYPE_LABELS[type]}
                    </h2>
                    <ul className="space-y-3">
                      {group.map((item) => {
                        const key = `${item.type}:${item.id}`
                        return (
                          <li key={key} className="border border-hairline rounded-lg p-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link to={item.route} className="min-h-11 inline-flex items-center text-slate-blue font-semibold underline">
                                {item.title}
                              </Link>
                              <button
                                type="button"
                                onClick={() => { void remove(item) }}
                                className="btn-secondary px-4"
                                aria-label={`Remove ${item.title} from My Learning Plan`}
                              >
                                Remove
                              </button>
                            </div>
                            <label htmlFor={`note-${key}`} className="block text-xs font-semibold text-charcoal mt-2">
                              Private note
                            </label>
                            <textarea
                              id={`note-${key}`}
                              value={notes[key] ?? ''}
                              maxLength={280}
                              rows={2}
                              onChange={(event) => setNotes((current) => ({ ...current, [key]: event.target.value }))}
                              placeholder="Optional. Only you can see this."
                              className="w-full mt-1 px-3 py-2 border border-hairline rounded-lg text-sm"
                            />
                            <button type="button" onClick={() => { void saveNote(item) }} className="btn-secondary px-4 mt-2">
                              Save note
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })
            )}
          </div>
        </DataNoticeGate>
      </main>
      <SafetyFooter />
    </div>
  )
}
