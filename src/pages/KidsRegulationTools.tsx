import { useState } from 'react'
import { Info } from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import PageHeader from '../components/PageHeader'
import SaveToPlanButton from '../components/SaveToPlanButton'
import { slugify } from '../lib/learning'
import { kidsVideos } from '../lib/kidsVideos'

const ageFilters = ['All ages', 'Ages 3\u20137', 'Ages 5\u201310', 'Ages 7+']

export default function KidsRegulationTools() {
  const [ageFilter, setAgeFilter] = useState('All ages')

  const visibleVideos =
    ageFilter === 'All ages' ? kidsVideos : kidsVideos.filter((v) => v.ageTag === ageFilter)

  return (
    <div className="page-shell">
      <PageHeader title="Regulation Tools for Kids" backTo="/dashboard" backLabel="Back to dashboard" />

      <main id="main-content" tabIndex={-1} className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-6">
          <h2 className="th-h2 mb-2">
            Regulation Tools for Kids
          </h2>
          <span className="section-accent" aria-hidden="true" />
          <p className="text-charcoal-80 leading-relaxed">
            Short guided videos to help your child's body and mind settle. This section is for you, the caregiver, to open and use together with your child; children do not have their own accounts. Try them together, and let your child pick the ones that feel good. There's no wrong way to use them.
          </p>
        </div>

        <div className="surface-card p-4 flex items-start gap-3 mb-6">
          <Info className="w-5 h-5 text-slate-blue shrink-0 mt-0.5" strokeWidth={2} />
          <p className="text-sm text-charcoal-80 leading-relaxed">
            These are invitations &mdash; your child can pause, stop, or skip anytime.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filter videos by age">
          {ageFilters.map((f) => (
            <button
              key={f}
              onClick={() => setAgeFilter(f)}
              aria-pressed={ageFilter === f}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                ageFilter === f
                  ? 'bg-slate-blue text-white'
                  : 'bg-white text-muted border border-hairline hover:border-slate-blue'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          {visibleVideos.map((video) => {
            const slug = slugify(video.title)
            return (
            <div key={video.title} id={slug} className="surface-card overflow-hidden">
              <div className="aspect-video bg-black">
                <iframe
                  src={video.embedUrl}
                  title={`Play ${video.title} video`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3 mb-1">
                  <h3 className="text-lg font-bold font-heading text-charcoal">{video.title}</h3>
                  <span className="text-xs bg-navy-tint text-slate-blue px-2 py-1 rounded-full shrink-0">{video.ageTag}</span>
                </div>
                <p className="text-sm text-charcoal-80 leading-relaxed mb-2">{video.description}</p>
                <p className="text-sm text-muted">
                  Video from{' '}
                  <a
                    href={video.channelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-slate-blue underline"
                  >
                    {video.channelName}
                  </a>
                  {' '}on YouTube.
                </p>
                <p className="text-[13px] leading-5 text-muted mt-1">Source: {video.source}</p>
                <SaveToPlanButton
                  className="btn-primary mt-4 w-full"
                  item={{
                    type: 'regulationTools',
                    id: slug,
                    title: video.title,
                    route: `/kids-regulation#${slug}`,
                  }}
                />
              </div>
            </div>
            )
          })}
        </div>
      </main>

      <SafetyFooter />
    </div>
  )
}
