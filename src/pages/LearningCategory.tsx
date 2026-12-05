import { Link, useParams, Navigate } from 'react-router-dom'
import { Clock, ChevronRight } from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import PageHeader from '../components/PageHeader'
import { CATEGORY_ART } from '../lib/categoryArt'
import { useArticles, readingMinutes, slugify } from '../lib/learning'
import PageShell from '../components/PageShell'

export default function LearningCategory() {
  const { categorySlug } = useParams<{ categorySlug: string }>()
  const { categories, loading } = useArticles()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-charcoal-70">
        Loading…
      </div>
    )
  }

  const category = categories.find((c) => c.slug === categorySlug)
  if (!category) {
    return <Navigate to="/learning" replace />
  }

  return (
    <PageShell>
      <PageHeader title={category.name} backTo="/learning" backLabel="Back to Learning Library" />

      <main id="main-content" tabIndex={-1} className="flex-1 container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-6 flex items-start gap-4">
          <div className="min-w-0">
            <p className="text-muted">
              {category.articles.length} article{category.articles.length !== 1 ? 's' : ''}
            </p>
            {category.description && <p className="text-muted mt-1">{category.description}</p>}
          </div>
          {CATEGORY_ART[category.slug] && (
            <img
              src={CATEGORY_ART[category.slug].src}
              alt={CATEGORY_ART[category.slug].alt}
              width="128"
              height="128"
              loading="lazy"
              decoding="async"
              className="h-24 w-24 shrink-0 object-contain md:h-32 md:w-32"
            />
          )}
        </div>

        <div className="space-y-3">
          {category.articles.map((article) => (
            <Link
              key={article.id}
              to={`/learning/${category.slug}/${slugify(article.title)}`}
              className="block bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition-shadow group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <h3 className="font-bold font-heading text-charcoal group-hover:text-slate-blue transition-colors">
                    {article.title}
                  </h3>
                  {article.summary && <p className="text-sm text-charcoal-80 mt-1.5 leading-relaxed">{article.summary}</p>}
                  <div className="flex items-center gap-3 mt-3 text-xs text-charcoal-70">
                    {article.author && <span>By {article.author}</span>}
                    {article.age_group && <span className="bg-sky-blue-bg text-slate-blue px-2 py-0.5 rounded-full">{article.age_group}</span>}
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {readingMinutes(article.content)} min read</span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-charcoal-70 group-hover:text-slate-blue transition-colors shrink-0 mt-1" />
              </div>
            </Link>
          ))}
        </div>
      </main>

      <SafetyFooter />
    </PageShell>
  )
}
