import { useState } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { Clock, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import RichText from '../components/RichText'
import ArticleBody from '../components/ArticleBody'
import PageHeader from '../components/PageHeader'
import { useArticles, readingMinutes, slugify, splitLines } from '../lib/learning'
import { ARTICLE_MODULES, COURSES, LOGIN_NOTE } from '../lib/courses'
import SaveToPlanButton from '../components/SaveToPlanButton'
import PageShell from '../components/PageShell'

export default function LearningArticle() {
  const { categorySlug, articleSlug } = useParams<{ categorySlug: string; articleSlug: string }>()
  const { categories, loading } = useArticles()
  const [refsOpen, setRefsOpen] = useState(false)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-charcoal-70">
        Loading…
      </div>
    )
  }

  const category = categories.find((c) => c.slug === categorySlug)
  const article = category?.articles.find((a) => slugify(a.title) === articleSlug)

  if (!category || !article) {
    return <Navigate to="/learning" replace />
  }

  const takeaways = splitLines(article.key_takeaways)
  const moduleName = ARTICLE_MODULES[article.title]
  const references = splitLines(article.further_reading)

  const idx = category.articles.findIndex((a) => a.id === article.id)
  const nextArticle = idx >= 0 && idx < category.articles.length - 1 ? category.articles[idx + 1] : null

  return (
    <PageShell>
      <PageHeader
        title={category.name}
        titleAs="p"
        backTo={`/learning/${category.slug}`}
        backLabel={`Back to ${category.name}`}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 container mx-auto px-4 py-8 max-w-2xl">
        <article>
          <p className="handout-kicker mb-3">For caregivers</p>
          <h1 className="th-h1 mt-3">{article.title}</h1>
          <span className="section-accent" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-3 mt-3 text-sm text-charcoal-70">
            {article.author && <span>By {article.author}</span>}
            {article.age_group && <span className="bg-sky-blue-bg text-slate-blue px-2 py-0.5 rounded-full text-xs">{article.age_group}</span>}
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {readingMinutes(article.content)} min read</span>
          </div>
          <SaveToPlanButton
            className="btn-primary mt-5"
            item={{
              type: 'articles',
              id: String(article.id),
              title: article.title,
              route: `/learning/${category.slug}/${slugify(article.title)}`,
            }}
          />

          <ArticleBody content={article.content} />

          {moduleName && (
            <p className="text-sm text-muted mt-8 leading-relaxed">
              Learn more in{' '}
              <a
                href={COURSES.core.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-slate-blue underline"
              >
                The Healing Home Approach™ Core Course
              </a>
              , module: {moduleName}. {LOGIN_NOTE}
            </p>
          )}

          {takeaways.length > 0 && (
            <div className="mt-8 bg-purple-tint rounded-xl p-5">
              <p className="handout-kicker mb-3">Takeaway</p>
              <ul className="space-y-3 mt-3">
                {takeaways.map((tk, i) => (
                  <li key={i} className="takeaway-line">
                    <RichText text={tk} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* References & Further Reading (accessible, collapsible) */}
          {references.length > 0 && (
            <div className="mt-10 bg-white rounded-xl border border-gray-100 overflow-hidden">
              <button
                onClick={() => setRefsOpen((o) => !o)}
                aria-expanded={refsOpen}
                className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors"
              >
                <span className="font-bold font-heading text-charcoal">References &amp; Further Reading</span>
                {refsOpen ? <ChevronUp className="w-5 h-5 text-charcoal-70" /> : <ChevronDown className="w-5 h-5 text-charcoal-70" />}
              </button>
              {refsOpen && (
                <ul className="border-t border-gray-100 px-6 py-4 space-y-2 list-disc pl-9">
                  {references.map((ref, i) => (
                    <li key={i} className="text-sm text-charcoal-80 leading-relaxed">
                      <RichText text={ref} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </article>

        {nextArticle && (
          <Link
            to={`/learning/${category.slug}/${slugify(nextArticle.title)}`}
            className="mt-8 flex items-center justify-between gap-3 bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition-shadow group"
          >
            <div>
              <p className="text-xs text-charcoal-70">Next in {category.name}</p>
              <p className="font-bold text-charcoal group-hover:text-slate-blue transition-colors">{nextArticle.title}</p>
            </div>
            <ArrowRight className="w-5 h-5 text-charcoal-70 group-hover:text-slate-blue transition-colors shrink-0" />
          </Link>
        )}
      </main>

      <SafetyFooter />
    </PageShell>
  )
}
