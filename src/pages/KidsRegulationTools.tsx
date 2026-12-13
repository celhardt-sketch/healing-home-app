import { useEffect, useState } from 'react'
import { Info } from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import PageHeader from '../components/PageHeader'
import SaveToPlanButton from '../components/SaveToPlanButton'
import { slugify } from '../lib/learning'
import { kidsVideos } from '../lib/kidsVideos'
import {
  adminVideoMatchesAge,
  bySortOrder,
  fetchActiveVideos,
  mediaUrl,
  videoPlacement,
  youtubeEmbedUrl,
  youtubeWatchUrl,
  type AdminVideoRow,
} from '../lib/adminMedia'

const ageFilters = ['All ages', 'Ages 3\u20137', 'Ages 5\u201310', 'Ages 7+']

function videoText(video: AdminVideoRow): string {
  return (video.description || '').trim() || (video.why_it_helps || '').trim() || 'A short video to try together.'
}

export default function KidsRegulationTools() {
  const [ageFilter, setAgeFilter] = useState('All ages')
  const [adminVideos, setAdminVideos] = useState<AdminVideoRow[]>([])

  useEffect(() => {
    let cancelled = false
    fetchActiveVideos().then((rows) => {
      if (!cancelled) setAdminVideos(rows)
    })
    return () => { cancelled = true }
  }, [])

  // A video tagged "All ages" stays in every age filter, same as admin videos.
  const visibleVideos =
    ageFilter === 'All ages'
      ? kidsVideos
      : kidsVideos.filter((v) => v.ageTag === ageFilter || v.ageTag === 'All ages')
  const visibleAdmin = bySortOrder(adminVideos).filter(
    (video) => videoPlacement(video.section) === 'kids' && adminVideoMatchesAge(video.age_group, ageFilter),
  )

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
            const slug = video.slug || slugify(video.title)
            return (
            <div key={video.fileUrl || video.embedUrl || video.title} id={slug} className="surface-card overflow-hidden">
              {video.fileUrl ? (
                <div className={video.portrait ? 'bg-black flex justify-center' : 'aspect-video bg-black'}>
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    poster={video.poster}
                    src={video.fileUrl}
                    title={`Play ${video.title} video`}
                    className={
                      video.portrait
                        ? 'aspect-[9/16] w-full max-w-sm max-h-[70vh] object-contain bg-black'
                        : 'w-full h-full'
                    }
                  />
                </div>
              ) : (
                <div className="aspect-video bg-black">
                  <iframe
                    src={video.embedUrl}
                    title={`Play ${video.title} video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
              )}
              <div className="p-5">
                <div className="flex items-start justify-between gap-3 mb-1">
                  <h3 className="text-lg font-bold font-heading text-charcoal">{video.title}</h3>
                  <span className="text-xs bg-navy-tint text-slate-blue px-2 py-1 rounded-full shrink-0">{video.ageTag}</span>
                </div>
                {video.duration ? (
                  <p className="text-xs text-charcoal-70 mb-2">{video.duration}</p>
                ) : null}
                <p className="text-sm text-charcoal-80 leading-relaxed mb-2">{video.description}</p>
                {video.disclaimer ? (
                  <p className="text-xs leading-relaxed text-charcoal-70 mb-2">{video.disclaimer}</p>
                ) : null}
                {video.fileUrl ? (
                  <p className="text-sm text-muted">
                    Video from <span className="font-semibold text-slate-blue">{video.source}</span>.
                  </p>
                ) : (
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
                )}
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
          {visibleAdmin.map((video) => {
            const slug = `admin-${video.id}`
            const embedUrl = youtubeEmbedUrl(video.youtube_url)
            const watchUrl = youtubeWatchUrl(video.youtube_url)
            const fileUrl = embedUrl ? '' : mediaUrl(video.file_url)
            const creditName = (video.creator_name || '').trim() || (embedUrl ? 'YouTube' : 'this app')
            const ageTag = (video.age_group || '').trim() || 'All ages'
            return (
              <div key={slug} id={slug} className="surface-card overflow-hidden">
                <div className="aspect-video bg-black">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={`Play ${video.title} video`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    />
                  ) : fileUrl ? (
                    <video
                      controls
                      playsInline
                      src={fileUrl}
                      title={`Play ${video.title} video`}
                      className="w-full h-full"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-4">
                      <p className="text-sm text-white text-center">This video is not ready to play yet.</p>
                    </div>
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <h3 className="text-lg font-bold font-heading text-charcoal">{video.title}</h3>
                    <span className="text-xs bg-navy-tint text-slate-blue px-2 py-1 rounded-full shrink-0">{ageTag}</span>
                  </div>
                  <p className="text-sm text-charcoal-80 leading-relaxed mb-2">{videoText(video)}</p>
                  <p className="text-sm text-muted">
                    Video from{' '}
                    {watchUrl ? (
                      <a
                        href={watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-slate-blue underline"
                      >
                        {creditName}
                      </a>
                    ) : (
                      <span className="font-semibold text-slate-blue">{creditName}</span>
                    )}
                    {embedUrl ? ' on YouTube.' : '.'}
                  </p>
                  {(video.creator_name || '').trim() && (
                    <p className="text-[13px] leading-5 text-muted mt-1">Source: {video.creator_name}</p>
                  )}
                  {(video.medically_reviewed_by || '').trim() && (
                    <p className="text-[13px] leading-5 text-muted mt-1">Reviewed by {video.medically_reviewed_by}.</p>
                  )}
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
