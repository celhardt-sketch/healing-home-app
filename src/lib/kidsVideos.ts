// Kid-facing regulation videos. Third-party videos can be removed or renamed by
// their owners. Channel names and URLs come from YouTube oEmbed author_name
// and author_url. Last verified: 2026-12-04.
export interface KidsVideo {
  title: string
  source: string
  channelName: string
  channelUrl: string
  description: string
  ageTag: string
  embedUrl: string
}

export const kidsVideos: KidsVideo[] = [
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
