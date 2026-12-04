import { useEffect, useMemo, useState } from 'react'
import { Search, Download, FileText, Filter } from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import PageHeader from '../components/PageHeader'
import IconTile from '../components/IconTile'
import SaveToPlanButton from '../components/SaveToPlanButton'
import { printables } from '../lib/printables'
import {
  bySortOrder,
  downloadLabel,
  fetchActivePrintables,
  mediaUrl,
  type AdminPrintableRow,
} from '../lib/adminMedia'

const builtInCategories = ['All', 'Emotion Charts', 'Visual Schedules', 'Regulation Tools', 'Story Guides', 'Worksheets', 'Checklists']

interface DisplayPrintable {
  id: string
  title: string
  description: string
  category: string
  ageRange: string
  file: string
  actionLabel: string
}

function adminCard(row: AdminPrintableRow): DisplayPrintable {
  const category = (row.category || '').trim() || 'Printables'
  return {
    id: `admin-${row.id}`,
    title: row.title,
    description: (row.description || '').trim() || 'A printable to use at home.',
    category,
    ageRange: (row.age_group || '').trim() || 'All ages',
    file: mediaUrl(row.file_url),
    actionLabel: downloadLabel(row.file_type),
  }
}

export default function PrintablesVault() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [adminPrintables, setAdminPrintables] = useState<AdminPrintableRow[]>([])

  useEffect(() => {
    let cancelled = false
    fetchActivePrintables().then((rows) => {
      if (!cancelled) setAdminPrintables(rows)
    })
    return () => { cancelled = true }
  }, [])

  const categories = useMemo(() => {
    const extra: string[] = []
    for (const row of adminPrintables) {
      const name = (row.category || '').trim()
      if (name && !builtInCategories.includes(name) && !extra.includes(name)) extra.push(name)
    }
    return [...builtInCategories, ...extra]
  }, [adminPrintables])

  const allPrintables = useMemo<DisplayPrintable[]>(() => {
    const builtIn = printables.map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      category: p.category,
      ageRange: p.ageRange,
      file: p.file,
      actionLabel: 'Download PDF',
    }))
    return [...builtIn, ...bySortOrder(adminPrintables).map(adminCard)]
  }, [adminPrintables])

  const filtered = allPrintables.filter((p) => {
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
            <div key={p.id} id={`printable-${p.id}`} className="surface-card p-6 hover:shadow-md transition-shadow flex flex-col">
              <div className="flex items-start gap-3 mb-3">
                <IconTile icon={FileText} tone="green" />
                <div>
                  <h3 className="font-bold text-charcoal text-sm">{p.title}</h3>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    <span className="text-xs bg-green-tint text-green-deep px-2 py-0.5 rounded-full">{p.category}</span>
                    <span className="text-xs text-charcoal-70">{p.ageRange}</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-charcoal-80 mb-4 flex-1">{p.description}</p>
              {p.file ? (
                <a
                  href={p.file}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${p.actionLabel}: ${p.title}`}
                  className="inline-flex items-center gap-2 min-h-11 text-sm text-slate-blue font-semibold hover:underline"
                >
                  <Download className="w-4 h-4" /> {p.actionLabel}
                </a>
              ) : (
                <p className="text-sm text-charcoal-70">This file is not ready yet.</p>
              )}
              <SaveToPlanButton
                className="btn-primary mt-3 w-full"
                item={{
                  type: 'printables',
                  id: p.id,
                  title: p.title,
                  route: `/printables#printable-${p.id}`,
                }}
              />
            </div>
          ))}
        </div>
      </main>

      <SafetyFooter />
    </div>
  )
}
