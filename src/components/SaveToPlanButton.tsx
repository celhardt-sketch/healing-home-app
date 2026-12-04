import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Save, Users, X } from 'lucide-react'
import {
  hasAuthToken,
  isOnPlan,
  listRegulationPlans,
  normalizeSavedItems,
  saveItemToPlan,
  type RegulationPlanRecord,
  type SavedItem,
} from '../lib/savedPlan'

interface SaveToPlanButtonProps {
  item: SavedItem
  className?: string
}

export default function SaveToPlanButton({ item, className = 'btn-primary' }: SaveToPlanButtonProps) {
  const [open, setOpen] = useState(false)
  const [plans, setPlans] = useState<RegulationPlanRecord[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle')
  const [savedName, setSavedName] = useState<string | null>(null)
  const [alreadyName, setAlreadyName] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => {
    setOpen(false)
    setPlans(null)
    setLoadError(false)
    setStatus('idle')
    setSavedName(null)
    setAlreadyName(null)
  }, [])

  useEffect(() => {
    if (!open) return
    const node = dialogRef.current
    const previouslyFocused = document.activeElement as HTMLElement | null
    const focusables = () => Array.from(
      node?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])') || [],
    )
    focusables()[0]?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
        return
      }
      if (event.key !== 'Tab' || !node) return
      const items = focusables()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previouslyFocused?.focus()
    }
  }, [open, close])

  const openDialog = () => {
    setOpen(true)
    setStatus('idle')
    setSavedName(null)
    setAlreadyName(null)
    if (!hasAuthToken()) {
      setPlans([])
      return
    }
    setPlans(null)
    setLoadError(false)
    listRegulationPlans()
      .then(setPlans)
      .catch(() => {
        setPlans([])
        setLoadError(true)
      })
  }

  const chooseChild = async (plan: RegulationPlanRecord) => {
    setStatus('saving')
    setAlreadyName(null)
    try {
      const result = await saveItemToPlan(plan.child_name, item)
      if (result === 'duplicate') setAlreadyName(plan.child_name)
      else setSavedName(plan.child_name)
      setStatus('idle')
    } catch {
      setStatus('error')
    }
  }

  const signedIn = hasAuthToken()

  return (
    <>
      <button type="button" className={className} onClick={openDialog} aria-haspopup="dialog">
        <Save className="w-4 h-4" aria-hidden="true" /> Save to my child&rsquo;s plan
      </button>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-to-plan-title"
            className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-lg"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 id="save-to-plan-title" className="text-lg font-bold font-heading text-charcoal">
                Save to my child&rsquo;s plan
              </h3>
              <button type="button" onClick={close} className="min-w-11 min-h-11 inline-flex items-center justify-center text-charcoal-70 hover:text-charcoal" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-charcoal-80 mb-4">
              Save <strong>{item.title}</strong> to a child&rsquo;s plan so you can find it later.
            </p>

            {savedName ? (
              <div className="text-center py-4">
                <Check className="w-10 h-10 text-green-deep mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm text-charcoal-80 mb-4">Saved to <strong>{savedName}</strong>&rsquo;s plan.</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  <Link to="/family-plan" className="btn-primary">View in Family Plan</Link>
                  <button type="button" onClick={close} className="btn-secondary">Done</button>
                </div>
              </div>
            ) : !signedIn ? (
              <div className="text-center py-2">
                <p className="text-sm text-charcoal-80 mb-4">Sign in to save this to a child&rsquo;s plan.</p>
                <Link to="/disclaimer" className="btn-primary">Sign in</Link>
              </div>
            ) : plans === null ? (
              <p className="text-sm text-charcoal-70">Loading your plans...</p>
            ) : loadError ? (
              <p className="text-sm text-[#B23A32]" role="alert">Could not load your plans. Please try again.</p>
            ) : plans.length === 0 ? (
              <div className="text-center py-2">
                <Users className="w-10 h-10 text-slate-blue/30 mx-auto mb-2" aria-hidden="true" />
                <p className="text-sm text-charcoal-80 mb-4">
                  You don&rsquo;t have a child&rsquo;s plan yet. Create one, then you can save tools to it.
                </p>
                <Link to="/family-plan" className="btn-primary">Create a plan</Link>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium text-charcoal">
                  {plans.length > 1 ? 'Choose which child\u2019s plan.' : 'Save this to this child\u2019s plan.'}
                </p>
                {plans.map((plan) => {
                  const saved = normalizeSavedItems(plan.plan_data?.saved_items)
                  const already = isOnPlan(saved, item) || alreadyName === plan.child_name
                  return (
                    <button
                      key={plan.child_name}
                      type="button"
                      onClick={() => chooseChild(plan)}
                      disabled={status === 'saving'}
                      className="w-full min-h-12 flex items-center justify-between gap-3 px-4 py-3 border border-hairline rounded-lg text-left hover:bg-sky-blue-bg disabled:opacity-50"
                    >
                      <span className="font-medium text-charcoal">{plan.child_name}</span>
                      {already
                        ? <span className="text-xs text-green-deep inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" aria-hidden="true" /> Already saved</span>
                        : <Save className="w-4 h-4 text-slate-blue" aria-hidden="true" />}
                    </button>
                  )
                })}
                {alreadyName && (
                  <p className="text-sm text-charcoal-80">Already on {alreadyName}&rsquo;s plan.</p>
                )}
                {status === 'error' && (
                  <p className="text-sm text-[#B23A32]" role="alert">Could not save. Please try again.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
