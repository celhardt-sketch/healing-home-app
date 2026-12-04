import { useState } from 'react'
import { Search, Download, FileText, Filter } from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import PageHeader from '../components/PageHeader'
import IconTile from '../components/IconTile'

const categories = ['All', 'Emotion Charts', 'Visual Schedules', 'Regulation Tools', 'Story Guides', 'Worksheets', 'Checklists']

const printables = [
  { id: '1', title: 'Feelings Check-In Chart', description: 'A visual tool for children to identify and communicate their current emotional state using faces and colors.', category: 'Emotion Charts', ageRange: 'Ages 3-10', file: '/printables/01_Feelings_Check-In_Chart.pdf' },
  { id: '2', title: 'Morning Routine Visual Schedule', description: 'Step by step visual schedule for morning routines. Predictability reduces anxiety and supports regulation.', category: 'Visual Schedules', ageRange: 'Ages 3-8', file: '/printables/02_Morning_Routine_Visual_Schedule.pdf' },
  { id: '3', title: 'Calm Down Corner Poster', description: 'A visual guide for the calm down corner showing available regulation tools and how to use them.', category: 'Regulation Tools', ageRange: 'Ages 3-10', file: '/printables/03_Calm_Down_Corner_Poster.pdf' },
  { id: '4', title: 'Bedtime Routine Cards', description: 'Visual sequence cards for bedtime routine. Each card shows one step with a simple illustration.', category: 'Visual Schedules', ageRange: 'Ages 3-8', file: '/printables/04_Bedtime_Routine_Cards.pdf' },
  { id: '5', title: 'Emotion Thermometer', description: 'A visual scale from 1-5 showing escalation levels with body cues and matching strategies.', category: 'Regulation Tools', ageRange: 'Ages 5-12', file: '/printables/05_Emotion_Thermometer.pdf' },
  { id: '6', title: 'A Story for New Places', description: 'A simple story template for preparing a child for new environments and transitions.', category: 'Story Guides', ageRange: 'Ages 3-8', file: '/printables/06_A_Story_for_New_Places.pdf' },
  { id: '7', title: 'My Body Map', description: 'An outline of a body for children to color where they feel different emotions. Builds interoception and body awareness.', category: 'Worksheets', ageRange: 'Ages 5-12', file: '/printables/07_My_Body_Map.pdf' },
  { id: '8', title: 'Daily Caregiver Self-Check', description: 'A simple checklist for caregivers to assess their own regulation, energy, and needs throughout the day.', category: 'Checklists', ageRange: 'For Caregivers', file: '/printables/10_Daily_Caregiver_Self-Check.pdf' },
  { id: '9', title: 'Trigger Tracking Log', description: 'A structured log for tracking behavioral triggers, antecedents, and outcomes to identify patterns.', category: 'Worksheets', ageRange: 'For Caregivers', file: '/printables/11_Trigger_Tracking_Log.pdf' },
  { id: '10', title: 'Growth Celebration Certificate', description: 'A printable certificate to celebrate growth moments and progress, reinforcing positive identity.', category: 'Worksheets', ageRange: 'Ages 3-12', file: '/printables/09_Growth_Celebration_Certificate.pdf' },
  { id: '11', title: 'Safety Plan Template', description: 'A structured safety plan for when a child is in crisis, including contacts, strategies, and escalation steps.', category: 'Checklists', ageRange: 'For Caregivers', file: '/printables/12_Family_Safety_Plan.pdf' },
  { id: '12', title: 'Breathing Exercise Cards', description: 'Visual cards demonstrating different breathing techniques: box breathing, belly breathing, flower breathing.', category: 'Regulation Tools', ageRange: 'Ages 3-10', file: '/printables/08_Breathing_Exercise_Cards.pdf' },
]

export default function PrintablesVault() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')

  const filtered = printables.filter((p) => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase())
    const matchCategory = category === 'All' || p.category === category
    return matchSearch && matchCategory
  })

  return (
    <div className="page-shell">
      <PageHeader title="Printables Library" backTo="/dashboard" backLabel="Back to dashboard" />

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-5xl mx-auto px-4 py-8 w-full">
        <div className="text-center mb-8">
          <p className="handout-kicker mb-3">For caregivers</p>
          <h2 className="th-h2 mb-2">
            Downloadable Resources
          </h2>
          <span className="section-accent mx-auto" aria-hidden="true" />
          <p className="text-charcoal-80">
            Visual schedules, emotion charts, regulation tools, and more. Print and use at home.
          </p>
        </div>

        <div className="mb-6">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal-70" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search printables..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Filter className="w-4 h-4 text-charcoal-70 mt-1.5" />
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`min-h-11 px-3 rounded-full text-sm font-medium transition-colors ${
                  category === c ? 'bg-slate-blue text-white' : 'bg-white text-muted border border-hairline hover:border-slate-blue'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <p className="text-sm text-charcoal-70 mb-4">{filtered.length} printables</p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div key={p.id} className="surface-card p-6 hover:shadow-md transition-shadow flex flex-col">
              <div className="flex items-start gap-3 mb-3">
                <IconTile icon={FileText} tone="green" />
                <div>
                  <h3 className="font-bold text-charcoal text-sm">{p.title}</h3>
                  <div className="flex gap-2 mt-1">
                    <span className="text-xs bg-green-tint text-green-deep px-2 py-0.5 rounded-full">{p.category}</span>
                    <span className="text-xs text-charcoal-70">{p.ageRange}</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-charcoal-80 mb-4 flex-1">{p.description}</p>
              <a
                href={p.file}
                download
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Download ${p.title} PDF`}
                className="inline-flex items-center gap-2 min-h-11 text-sm text-slate-blue font-semibold hover:underline"
              >
                <Download className="w-4 h-4" /> Download PDF
              </a>
            </div>
          ))}
        </div>
      </main>

      <SafetyFooter />
    </div>
  )
}
