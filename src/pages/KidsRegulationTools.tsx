import { useState } from 'react'
import { Info } from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import PageHeader from '../components/PageHeader'

// Kid-facing regulation videos. Third-party videos can be removed or renamed by
// their owners. Channel names and URLs come from YouTube oEmbed author_name
// and author_url. Last verified: 2026-12-04.
interface KidsVideo {
  title: string
  source: string
  channelName: string
  channelUrl: string
  description: string
  ageTag: string
  embedUrl: string
}

const kidsVideos: KidsVideo[] = [
  {
    title: 'Belly Breathing',
    source: 'Sesame Street (Sesame Workshop)',
    channelName: 'Sesame Street',
    channelUrl: 'https://www.youtube.com/@SesameStreet',
    description: 'Elmo, Common & Colbie Caillat sing "Belly Breathe" — deep breathing to calm big feelings.',
    ageTag: 'Ages 3\u20137',
    embedUrl: 'https://www.youtube.com/embed/_mZbzDOpylA',
  },
  {
    title: 'Melting (Guided Calm-Down)',
    source: 'GoNoodle',
    channelName: 'GoNoodle | Get Moving',
    channelUrl: 'https://www.youtube.com/@GoNoodle',
    description: 'A guided relaxation to "melt" away the frozen, angry, or scared feeling.',
    ageTag: 'Ages 5\u201310',
    embedUrl: 'https://www.youtube.com/embed/fTzXFPh6CPI',
  },
  {
    title: 'Be the Pond (Mindfulness)',
    source: 'Cosmic Kids Zen Den',
    channelName: 'Cosmic Kids Yoga',
    channelUrl: 'https://www.youtube.com/@CosmicKidsYoga',
    description: 'Teaches noticing feelings without being swept up by them.',
    ageTag: 'Ages 5\u201310',
    embedUrl: 'https://www.youtube.com/embed/wf5K3pP2IUQ',
  },
  {
    title: 'Body Scan',
    source: 'Smiling Mind (mental-health nonprofit)',
    channelName: 'Smiling Mind',
    channelUrl: 'https://www.youtube.com/@SmilingMindTV',
    description: 'A guided head-to-toe body scan to release tension.',
    ageTag: 'Ages 7+',
    embedUrl: 'https://www.youtube.com/embed/VxYC_UcQ0PI',
  },
  {
    title: '5-4-3-2-1 Senses Grounding',
    source: 'The Partnership in Education, Duquesne University (NIH-funded)',
    channelName: 'The Partnership In Education',
    channelUrl: 'https://www.youtube.com/@ThePartnershipinEducation',
    description: 'The five-senses grounding technique to come back to the present moment.',
    ageTag: 'Ages 7+',
    embedUrl: 'https://www.youtube.com/embed/30VMIEmA114',
  },
  {
    title: 'Five-Finger Breathing',
    source: "CHOC Children's (Children's Hospital of Orange County)",
    channelName: "Rady Children's Health - Orange County",
    channelUrl: 'https://www.youtube.com/@radychildrens_oc',
    description: 'Trace your hand while breathing — a self-contained tool needing only your hands.',
    ageTag: 'Ages 4+',
    embedUrl: 'https://www.youtube.com/embed/67JDaNcX3gE',
  },
]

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
          {visibleVideos.map((video) => (
            <div key={video.title} className="surface-card overflow-hidden">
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
              </div>
            </div>
          ))}
        </div>
      </main>

      <SafetyFooter />
    </div>
  )
}
