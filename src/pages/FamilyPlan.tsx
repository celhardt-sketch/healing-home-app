import { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, Users, Plus, Edit3, Trash2, Save, X, ChevronDown, ChevronUp,
  Printer, AlertTriangle, Shield, BookOpen, FileText, Wrench, Download,
  CheckCircle, RefreshCw, Heart,
} from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import DataNoticeGate from '../components/DataNoticeGate'
import CourseLink from '../components/CourseLink'
import FindToolToAdd from '../components/FindToolToAdd'
import CaregiversPanel from '../components/CaregiversPanel'
import { getAuthToken } from '../lib/authToken'
import {
  emptySavedItems,
  normalizeSavedItems,
  removeItemFromPlan,
  saveItemToPlan,
  SAVED_ITEM_TYPES,
  SAVED_TYPE_LABELS,
  type SavedItem,
  type SavedItems,
  type SavedItemType,
} from '../lib/savedPlan'

const API_URL = import.meta.env.VITE_API_URL || ''

function getToken(): string {
  return getAuthToken() || ''
}

// --- Section definitions ---

interface SectionDef {
  key: string
  label: string
  instruction: string
  presets: string[]
  color: string
  selectedColor: string
}

const SECTIONS: SectionDef[] = [
  {
    key: 'earlyWarning',
    label: 'A. Early Warning Signs',
    instruction: 'What does this child look like before a full escalation?',
    presets: ['Voice gets louder', 'Withdraws or goes silent', 'Starts arguing', 'Paces or fidgets', 'Clings or pushes away'],
    color: 'bg-white border-gray-200 text-charcoal-70',
    selectedColor: 'bg-caution-bg border-caution-ink/30 text-caution-ink',
  },
  {
    key: 'nervousSystem',
    label: 'B. Likely Nervous System State',
    instruction: 'Select all that apply. This is not a diagnosis. This helps you respond with the right strategy.',
    presets: ['Fight', 'Flight', 'Freeze', 'Fawn'],
    color: 'bg-white border-gray-200 text-charcoal-70',
    selectedColor: 'bg-purple-tint border-purple-deep/30 text-purple-deep',
  },
  {
    key: 'triggers',
    label: 'C. Common Triggers',
    instruction: "What situations commonly strain this child's nervous system?",
    presets: ['Transitions', 'School mornings', 'Bedtime', 'Being corrected', 'Sibling conflict', 'Public settings', 'Visitations', 'Court-related events'],
    color: 'bg-white border-gray-200 text-charcoal-70',
    selectedColor: 'bg-navy-tint border-slate-blue/30 text-slate-blue',
  },
  {
    key: 'whatHelps',
    label: 'D. What Helps Fastest',
    instruction: 'When things escalate, what helps regulate this child most quickly?',
    presets: ['Movement', 'Quiet space', 'Firm boundary', 'Deep pressure', 'Humor', 'Physical proximity', 'Reduced words', 'Structured choices'],
    color: 'bg-white border-gray-200 text-charcoal-70',
    selectedColor: 'bg-sky-blue-bg border-sky-blue/30 text-slate-blue',
  },
  {
    key: 'makesWorse',
    label: 'E. What Makes It Worse',
    instruction: 'What tends to escalate this child further?',
    presets: ['Lecturing', 'Public correction', 'Raised voices', 'Too many words', 'Removing control suddenly'],
    color: 'bg-white border-gray-200 text-charcoal-70',
    selectedColor: 'bg-caution-bg border-caution-ink/30 text-caution-ink',
  },
  {
    key: 'growthFocus',
    label: 'F. Calm-Time Growth Focus',
    instruction: 'What skill are we currently building?',
    presets: ['Asking for space', 'Using words instead of hitting', 'Staying in the room', 'Truth-telling', 'Safe body choices'],
    color: 'bg-white border-gray-200 text-charcoal-70',
    selectedColor: 'bg-growth-green/10 border-growth-green/20 text-growth-green-ink',
  },
]

// --- Types ---

interface PlanData {
  [sectionKey: string]: string[]
}

interface RegulationPlan {
  id?: number
  child_name: string
  plan_data: PlanData
  saved_items: SavedItems
  created_at?: string
  updated_at?: string
}

const EMPTY_SAVED_ITEMS: SavedItems = emptySavedItems()

const SAVED_SECTION_ICONS: Record<SavedItemType, typeof Shield> = {
  firstAidCards: Shield,
  scripts: FileText,
  regulationTools: Wrench,
  articles: BookOpen,
  printables: Download,
  tryAgain: RefreshCw,
  regulateMe: Heart,
  growthSequence: CheckCircle,
}

const EMPTY_PLAN: RegulationPlan = {
  child_name: '',
  plan_data: {},
  saved_items: { ...EMPTY_SAVED_ITEMS },
}


export default function FamilyPlan() {
  const [plans, setPlans] = useState<RegulationPlan[]>([])
  const [editing, setEditing] = useState<RegulationPlan | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())
  const [customInputs, setCustomInputs] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [showPrintFlow, setShowPrintFlow] = useState(false)
  const [printPlan, setPrintPlan] = useState<RegulationPlan | null>(null)
  const [printSections, setPrintSections] = useState<Set<string>>(new Set(SECTIONS.map(s => s.key)))
  const [printConsentAcked, setPrintConsentAcked] = useState(false)
  const [expandedPlan, setExpandedPlan] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [undo, setUndo] = useState<{ childName: string; item: SavedItem } | null>(null)
  const [itemMessage, setItemMessage] = useState<{ childName: string; text: string } | null>(null)
  const [printSaved, setPrintSaved] = useState<Set<SavedItemType>>(new Set(SAVED_ITEM_TYPES))
  const printRef = useRef<HTMLDivElement>(null)

  // Load plans from API
  const loadPlans = useCallback(async () => {
    const token = getToken()
    if (!token) return
    try {
      const res = await fetch(`${API_URL}/api/regulation-plan/list`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return
      const data = await res.json()
      setPlans(data.map((p: RegulationPlan & { plan_data: PlanData & { saved_items?: SavedItems } }) => {
        const { saved_items: si, ...planFields } = p.plan_data as PlanData & { saved_items?: unknown }
        return {
          ...p,
          saved_items: normalizeSavedItems(si),
          plan_data: planFields as PlanData,
        }
      }))
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    const token = getToken()
    if (!token) return
    let cancelled = false
    fetch(`${API_URL}/api/regulation-plan/list`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.ok ? res.json() : [])
      .then((data: (RegulationPlan & { plan_data: PlanData & { saved_items?: SavedItems } })[]) => {
        if (cancelled) return
        setPlans(data.map(p => {
          const { saved_items: si, ...planFields } = p.plan_data as PlanData & { saved_items?: unknown }
          return {
            ...p,
            saved_items: normalizeSavedItems(si),
            plan_data: planFields as PlanData,
          }
        }))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const completedCount = (plan: RegulationPlan) =>
    SECTIONS.filter(s => (plan.plan_data[s.key] || []).length > 0).length

  const startNew = () => {
    setEditing({ ...EMPTY_PLAN })
    setExpandedSections(new Set())
    setCustomInputs({})
    setShowForm(true)
  }

  const startEdit = (plan: RegulationPlan) => {
    setEditing({ ...plan, plan_data: { ...plan.plan_data }, saved_items: { ...plan.saved_items } })
    setExpandedSections(new Set())
    setCustomInputs({})
    setShowForm(true)
  }

  const toggleSection = (key: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const toggleChip = (sectionKey: string, chip: string) => {
    if (!editing) return
    const current = editing.plan_data[sectionKey] || []
    setEditing({
      ...editing,
      plan_data: {
        ...editing.plan_data,
        [sectionKey]: current.includes(chip) ? current.filter(c => c !== chip) : [...current, chip],
      },
    })
  }

  const addCustomChip = (sectionKey: string) => {
    const value = (customInputs[sectionKey] || '').trim()
    if (!value || !editing) return
    const current = editing.plan_data[sectionKey] || []
    if (!current.includes(value)) {
      setEditing({
        ...editing,
        plan_data: {
          ...editing.plan_data,
          [sectionKey]: [...current, value],
        },
      })
    }
    setCustomInputs({ ...customInputs, [sectionKey]: '' })
  }

  const savePlan = async () => {
    if (!editing || !editing.child_name.trim()) return
    setSaving(true)
    setSaveError(null)
    const token = getToken()
    if (!token) {
      setSaveError('Please log in to save your plan.')
      setSaving(false)
      return
    }
    try {
      const res = await fetch(`${API_URL}/api/regulation-plan/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          child_name: editing.child_name.trim(),
          plan_data: { ...editing.plan_data, saved_items: editing.saved_items },
        }),
      })
      if (!res.ok) {
        const detail = await res.text().catch(() => 'Unknown error')
        setSaveError(`Save failed: ${detail}`)
        setSaving(false)
        return
      }
      await loadPlans()
      setEditing(null)
      setShowForm(false)
    } catch {
      setSaveError('Could not connect to server. Please try again.')
    }
    setSaving(false)
  }

  const deletePlan = async (plan: RegulationPlan) => {
    if (!plan.id) return
    const token = getToken()
    await fetch(`${API_URL}/api/regulation-plan/${plan.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
    loadPlans()
  }

  const openPrintFlow = (plan: RegulationPlan) => {
    setPrintPlan(plan)
    setPrintSections(new Set(SECTIONS.map(s => s.key)))
    setPrintSaved(new Set(SAVED_ITEM_TYPES))
    setPrintConsentAcked(false)
    setShowPrintFlow(true)
  }

  const removeSavedItem = async (childName: string, item: SavedItem) => {
    setItemMessage(null)
    try {
      await removeItemFromPlan(childName, item)
      setUndo({ childName, item })
      await loadPlans()
    } catch {
      setItemMessage({ childName, text: 'Could not remove that. Please try again.' })
    }
  }

  const undoRemove = async () => {
    if (!undo) return
    setItemMessage(null)
    try {
      await saveItemToPlan(undo.childName, undo.item)
      setUndo(null)
      await loadPlans()
    } catch {
      setItemMessage({ childName: undo.childName, text: 'Could not put that back. Please try again.' })
    }
  }

  const handlePrint = () => {
    if (!printConsentAcked) return
    const printContent = printRef.current
    if (!printContent) return
    const printWindow = window.open('', '_blank')
    if (!printWindow) return
    printWindow.document.write(`
      <!DOCTYPE html>
      <html><head><title>Regulation Plan</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 700px; margin: 40px auto; color: #333; line-height: 1.5; }
        h1 { font-size: 22px; margin-bottom: 4px; }
        h2 { font-size: 16px; margin: 24px 0 8px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
        .chip { display: inline-block; padding: 4px 12px; margin: 3px; border: 1px solid #ccc; border-radius: 16px; font-size: 13px; }
        .field { border-bottom: 1px solid #999; display: inline-block; width: 250px; margin-left: 8px; }
        .meta { margin-top: 24px; font-size: 13px; color: #666; }
        .disclaimer { margin-top: 32px; font-size: 11px; color: #888; font-style: italic; border-top: 1px solid #ddd; padding-top: 12px; }
        @media print { body { margin: 20px; } }
      </style></head><body>
      ${printContent.innerHTML}
      </body></html>
    `)
    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => printWindow.print(), 300)
  }

  // Print flow modal
  const renderPrintFlow = () => {
    if (!showPrintFlow || !printPlan) return null
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-charcoal">Print to Share with Caregivers</h3>
            <button type="button" onClick={() => setShowPrintFlow(false)} className="min-w-11 min-h-11 inline-flex items-center justify-center text-charcoal-70 hover:text-charcoal" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Consent notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-charcoal mb-1">Before you share</h4>
                <p className="text-xs text-charcoal-80 leading-relaxed">
                  This plan contains sensitive information about a child. Follow your family&rsquo;s and agency&rsquo;s privacy rules, and get permission from the child&rsquo;s guardian before sharing it with anyone. Foster and kinship caregivers may need agency or guardian sign-off, since you may not hold that authority yourself.
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2 mt-3 cursor-pointer">
              <input
                type="checkbox"
                checked={printConsentAcked}
                onChange={() => setPrintConsentAcked(!printConsentAcked)}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="text-xs text-charcoal-80 font-medium">I understand and have appropriate permission to share this plan.</span>
            </label>
          </div>

          {/* Section selection */}
          <div className="mb-4">
            <h4 className="text-sm font-bold text-charcoal mb-2">Select sections to include:</h4>
            <div className="space-y-2">
              {SECTIONS.map(s => (
                <label key={s.key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={printSections.has(s.key)}
                    onChange={() => {
                      setPrintSections(prev => {
                        const next = new Set(prev)
                        if (next.has(s.key)) next.delete(s.key)
                        else next.add(s.key)
                        return next
                      })
                    }}
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span className="text-sm text-charcoal">{s.label}</span>
                  <span className="text-xs text-charcoal-70">({(printPlan.plan_data[s.key] || []).length} selected)</span>
                </label>
              ))}
              {SAVED_ITEM_TYPES.filter((type) => (printPlan.saved_items[type] || []).length > 0).map((type) => (
                <label key={type} className="flex items-center gap-2 cursor-pointer min-h-11">
                  <input
                    type="checkbox"
                    checked={printSaved.has(type)}
                    onChange={() => {
                      setPrintSaved((prev) => {
                        const next = new Set(prev)
                        if (next.has(type)) next.delete(type)
                        else next.add(type)
                        return next
                      })
                    }}
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <span className="text-sm text-charcoal">Saved {SAVED_TYPE_LABELS[type]}</span>
                  <span className="text-xs text-charcoal-70">({printPlan.saved_items[type].length})</span>
                </label>
              ))}
            </div>
          </div>

          <button
            onClick={handlePrint}
            disabled={!printConsentAcked || (printSections.size === 0 && !SAVED_ITEM_TYPES.some((type) => printSaved.has(type) && (printPlan.saved_items[type] || []).length > 0))}
            className="w-full flex items-center justify-center gap-2 bg-slate-blue text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-slate-blue-dark disabled:opacity-50 transition-colors"
          >
            <Printer className="w-4 h-4" /> Print / Save as PDF
          </button>

          {/* Hidden printable content */}
          <div className="hidden">
            <div ref={printRef}>
              <h1>Regulation Plan</h1>
              <p>Child&rsquo;s first name or nickname: {printPlan.child_name}</p>
              <p style={{ marginTop: '8px' }}>Full name (optional): <span className="field">&nbsp;</span></p>
              <p>Date of birth (optional): <span className="field">&nbsp;</span></p>
              {SECTIONS.filter(s => printSections.has(s.key)).map(s => {
                const items = printPlan.plan_data[s.key] || []
                if (items.length === 0) return null
                return (
                  <div key={s.key}>
                    <h2>{s.label}</h2>
                    <p style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>{s.instruction}</p>
                    <div>{items.map(item => <span key={item} className="chip">{item}</span>)}</div>
                  </div>
                )
              })}
              {SAVED_ITEM_TYPES.filter((type) => printSaved.has(type) && (printPlan.saved_items[type] || []).length > 0).map((type) => (
                <div key={type}>
                  <h2>Saved {SAVED_TYPE_LABELS[type]}</h2>
                  <div>{printPlan.saved_items[type].map((item) => <span key={item.id} className="chip">{item.title}</span>)}</div>
                </div>
              ))}
              <div className="meta">
                <p>Prepared by caregiver on {new Date().toLocaleDateString()}</p>
              </div>
              <div className="disclaimer">
                <p>This is a caregiver planning tool, not a clinical assessment. Defer to the child&rsquo;s treatment team for clinical guidance.</p>
                <p>The Healing Home Approach &mdash; Elhardt Family Wellness</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Render edit form
  const renderEditForm = () => {
    if (!editing) return null
    const completed = completedCount(editing)
    return (
      <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold font-heading text-charcoal">Regulation Plan</h3>
            <p className="text-sm text-charcoal-70">Tap to view and edit</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-charcoal-70 bg-gray-100 px-3 py-1 rounded-full">
              {completed}/6 sections
            </span>
            <button onClick={() => { setShowForm(false); setEditing(null) }} className="text-charcoal-70 hover:text-charcoal">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <p className="text-xs text-charcoal-70 italic mb-4">
          For privacy protection, use first name or nickname only. A printable version includes blank spaces for full name and DOB if needed for professionals.
        </p>

        <div className="mb-6">
          <label className="block text-sm font-medium text-charcoal mb-1">Child&rsquo;s first name or nickname</label>
          <input
            type="text"
            value={editing.child_name}
            onChange={(e) => setEditing({ ...editing, child_name: e.target.value })}
            placeholder="First name or nickname only"
            className="w-full max-w-xs px-3 py-2 border border-gray-200 rounded-lg"
          />
        </div>

        <p className="text-xs text-charcoal-70 italic mb-6">
          This is a caregiver planning tool, not a clinical assessment. Defer to your child&rsquo;s treatment team for clinical guidance.
        </p>

        {/* Sections A-F */}
        <div className="space-y-3">
          {SECTIONS.map((section) => {
            const selected = editing.plan_data[section.key] || []
            const isExpanded = expandedSections.has(section.key)
            const allChips = [...section.presets, ...selected.filter(c => !section.presets.includes(c))]
            return (
              <div key={section.key} className="border border-gray-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => toggleSection(section.key)}
                  className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors"
                  aria-expanded={isExpanded}
                  aria-label={section.label}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-charcoal">{section.label}</span>
                    {selected.length > 0 && (
                      <span className="text-xs bg-slate-blue/10 text-slate-blue px-2 py-0.5 rounded-full">
                        {selected.length} selected
                      </span>
                    )}
                  </div>
                  {isExpanded ? <ChevronUp className="w-4 h-4 text-charcoal-70" /> : <ChevronDown className="w-4 h-4 text-charcoal-70" />}
                </button>
                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-gray-100 pt-3">
                    <p className="text-xs text-charcoal-70 mb-3">{section.instruction}</p>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {allChips.map((chip) => (
                        <button
                          key={chip}
                          onClick={() => toggleChip(section.key, chip)}
                          className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                            selected.includes(chip) ? section.selectedColor : section.color
                          }`}
                          role="checkbox"
                          aria-checked={selected.includes(chip)}
                          aria-label={chip}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={customInputs[section.key] || ''}
                        onChange={(e) => setCustomInputs({ ...customInputs, [section.key]: e.target.value })}
                        onKeyDown={(e) => { if (e.key === 'Enter') addCustomChip(section.key) }}
                        placeholder="Add your own - please don't include identifying details"
                        className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm"
                      />
                      <button
                        onClick={() => addCustomChip(section.key)}
                        className="flex items-center gap-1 px-3 py-1.5 text-sm text-slate-blue border border-slate-blue/30 rounded-lg hover:bg-slate-blue/5 transition-colors"
                      >
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Save button */}
        <div className="mt-6 flex gap-3">
          <button
            onClick={savePlan}
            disabled={!editing.child_name.trim() || saving}
            className="flex items-center gap-2 bg-slate-blue text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-slate-blue-dark disabled:opacity-50 transition-colors"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Plan'}
          </button>
          {saveError && (
            <p className="text-xs text-red-600 mt-2">{saveError}</p>
          )}
        </div>
      </div>
    )
  }

  // Render plan card (view mode)
  const renderPlanCard = (plan: RegulationPlan) => {
    const completed = completedCount(plan)
    const isExpanded = expandedPlan === plan.child_name
    return (
      <div key={plan.child_name} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <button
          onClick={() => setExpandedPlan(isExpanded ? null : plan.child_name)}
          className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors"
        >
          <div>
            <h3 className="text-lg font-bold font-heading text-charcoal">{plan.child_name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-charcoal-70">{completed}/6 sections</span>
              {completed === 6 && <CheckCircle className="w-3.5 h-3.5 text-green-deep" />}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isExpanded ? <ChevronUp className="w-5 h-5 text-charcoal-70" /> : <ChevronDown className="w-5 h-5 text-charcoal-70" />}
          </div>
        </button>

        {isExpanded && (
          <div className="border-t border-gray-100 p-5 space-y-4">
            {/* Section chips summary */}
            {SECTIONS.map(s => {
              const items = plan.plan_data[s.key] || []
              if (items.length === 0) return null
              return (
                <div key={s.key}>
                  <h4 className="text-xs font-semibold text-charcoal-70 uppercase mb-1">{s.label}</h4>
                  <div className="flex flex-wrap gap-1">
                    {items.map(item => (
                      <span key={item} className={`text-xs px-2 py-0.5 rounded-full border ${s.selectedColor}`}>{item}</span>
                    ))}
                  </div>
                </div>
              )
            })}

            <div className="border-t border-gray-100 pt-4 mt-4">
              <FindToolToAdd
                childName={plan.child_name}
                savedItems={plan.saved_items}
                onSaved={() => { void loadPlans() }}
              />
              {undo && undo.childName === plan.child_name && (
                <div className="mb-3 flex flex-wrap items-center gap-2 bg-sky-blue-bg border border-sky-blue/30 rounded-lg px-3 py-2" role="status">
                  <p className="text-sm text-charcoal">Removed {undo.item.title}.</p>
                  <button type="button" onClick={() => { void undoRemove() }} className="btn-secondary px-4">Undo</button>
                  <button type="button" onClick={() => setUndo(null)} className="btn-secondary px-4">Dismiss</button>
                </div>
              )}
              {itemMessage && itemMessage.childName === plan.child_name && (
                <p className="text-sm text-[#B23A32] mb-3" role="alert">{itemMessage.text}</p>
              )}
              {SAVED_ITEM_TYPES.every((type) => (plan.saved_items[type] || []).length === 0) ? (
                <p className="text-sm text-charcoal-70">Nothing saved yet. Search above, or use Save to a plan on a tool.</p>
              ) : (
                SAVED_ITEM_TYPES.map((type) => {
                  const items = plan.saved_items[type] || []
                  if (items.length === 0) return null
                  const Icon = SAVED_SECTION_ICONS[type]
                  return (
                    <div key={type} className="mb-4">
                      <h4 className="text-xs font-semibold text-charcoal-70 uppercase mb-1 flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5 text-slate-blue" aria-hidden="true" />
                        Saved {SAVED_TYPE_LABELS[type]}
                      </h4>
                      <ul className="space-y-1">
                        {items.map((item) => (
                          <li key={`${item.type}-${item.id}`} className="flex flex-wrap items-center gap-2">
                            <Link to={item.route} className="min-h-11 inline-flex items-center text-slate-blue font-semibold underline">
                              {item.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => { void removeSavedItem(plan.child_name, item) }}
                              className="btn-secondary px-4"
                              aria-label={`Remove ${item.title} from this plan`}
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
              <button
                onClick={() => startEdit(plan)}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-blue border border-slate-blue/30 rounded-lg hover:bg-slate-blue/5 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Plan
              </button>
              <button
                onClick={() => openPrintFlow(plan)}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-charcoal-70 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" /> Print to Share with Caregivers
              </button>
              <button
                onClick={() => deletePlan(plan)}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-red-500 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="page-shell">
      <div className="bg-white border-b border-hairline">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" aria-label="Back to dashboard" className="text-charcoal hover:text-slate-blue">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <img src="/logo.png" alt="The Healing Home Approach" className="h-14 w-auto shrink-0" />
            <h1 className="text-xl font-bold font-heading text-charcoal flex items-center gap-2">
              <Users className="w-5 h-5 text-slate-blue" />
              My Family Plan
            </h1>
          </div>
          {!showForm && (
            <button
              onClick={startNew}
              className="flex items-center gap-2 bg-slate-blue text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-blue-dark transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Child
            </button>
          )}
        </div>
      </div>

      <main id="main-content" tabIndex={-1} className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        <DataNoticeGate featureKey="family_plan_shared" title="My Family Plan">
        {/* Page intro */}
        <div className="text-center mb-4">
          <p className="text-charcoal-80 text-sm leading-relaxed">
            Child regulation plans are shared with your co-caregiver. Your gratitude journal, growth moments, and My Learning Plan stay private to this login.
          </p>
        </div>

        <CourseLink course="calming" note="This family safety plan lines up with Calming the Storm." />

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4 text-xs text-charcoal-70 leading-relaxed">
          <p>
            Profiles are organizational tools only, not assessments. No profile data is used for diagnosis or prediction. A co-caregiver you invite can view and edit these child plans. They are not shared outside your household. This system reduces cognitive load, not replaces professional judgment.
          </p>
        </div>

        <div className="bg-caution-bg border border-caution-ink/30 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-caution-ink shrink-0 mt-0.5" />
            <p className="text-xs text-charcoal-80 leading-relaxed">
              <strong>Important:</strong> Information stored in this app, including child profiles and caregiver notes, could potentially be subject to legal discovery or subpoena in custody, dependency, or other legal proceedings. Avoid recording diagnostic language, investigative observations, or information that could be misinterpreted outside of its caregiving context.
            </p>
          </div>
        </div>

        <CaregiversPanel />

        {showForm && editing ? (
          renderEditForm()
        ) : plans.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-16 h-16 text-slate-blue/20 mx-auto mb-4" />
            <h3 className="text-xl font-bold font-heading text-charcoal mb-2">No Plans Yet</h3>
            <p className="text-charcoal-80 mb-6">
              Create a regulation plan for each child in your care to keep their patterns, strategies, and growth focus organized.
            </p>
            <button
              onClick={startNew}
              className="inline-flex items-center gap-2 bg-slate-blue text-white px-6 py-3 rounded-lg font-semibold hover:bg-slate-blue-dark transition-colors"
            >
              <Plus className="w-4 h-4" /> Create First Plan
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {plans.map(renderPlanCard)}
          </div>
        )}
        </DataNoticeGate>
      </main>

      {renderPrintFlow()}
      <SafetyFooter />
    </div>
  )
}
