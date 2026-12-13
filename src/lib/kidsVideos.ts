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
  /** YouTube embed. Leave this off when fileUrl is a video hosted with the app. */
  embedUrl?: string
  /** Same-origin MP4, for example /videos/grounding-54321.mp4 */
  fileUrl?: string
  /** Portrait 9:16 frame. YouTube cards stay 16:9. */
  portrait?: boolean
  /** Shown on the card only when set. YouTube entries leave this blank. */
  duration?: string
  /** Short safety line under the description. */
  disclaimer?: string
  /**
   * Page anchor. Set only when another video already uses the same title,
   * so each card keeps its own link.
   */
  slug?: string
}

export const kidsVideos: KidsVideo[] = [
  {
    title: '5-4-3-2-1 Grounding',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      "A calming game to do together. Notice 5 things you can see, 4 you can feel, 3 you can hear, 2 you can smell, and 1 you can taste (or one kind thing to say to yourself). It's okay to skip any step.",
    ageTag: 'All ages',
    duration: '90 seconds',
    disclaimer:
      'Educational only, not therapy or a therapeutic relationship. In crisis, call or text 988. In an emergency, call 911.',
    fileUrl: '/videos/grounding-54321.mp4',
    portrait: true,
  },
  {
    title: 'Body Scan',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'A gentle body scan to do together, from a soft face to wiggly toes. You can skip any part, keep your eyes open, or wiggle and look around if anything feels uncomfortable. Whatever you notice is okay.',
    ageTag: 'All ages',
    duration: '96 seconds',
    disclaimer:
      'Educational only, not therapy or a therapeutic relationship. In crisis, call or text 988. In an emergency, call 911.',
    fileUrl: '/videos/body-scan.mp4',
    portrait: true,
    // The Smiling Mind YouTube video is also titled Body Scan.
    slug: 'body-scan-together',
  },
  {
    title: 'Box Breathing',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'Trace a square together with a slow count of four: breathe in, hold, breathe out, hold. Holds are only if you like. You can skip any part, and whatever you notice is okay.',
    ageTag: 'All ages',
    duration: '2 min 48 sec',
    disclaimer:
      'Educational only, not therapy or a therapeutic relationship. In crisis, call or text 988. In an emergency, call 911.',
    fileUrl: '/videos/box-breathing.mp4',
    portrait: true,
  },
  {
    title: 'Five-Finger Breathing',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'Hold one hand up like a star and trace it together. Slide up a finger as you breathe in, and down as you breathe out. You can skip any part, and whatever you notice is okay.',
    ageTag: 'All ages',
    duration: '3 min 17 sec',
    disclaimer:
      'Educational only, not therapy or a therapeutic relationship. In crisis, call or text 988. In an emergency, call 911.',
    fileUrl: '/videos/five-finger-breathing.mp4',
    portrait: true,
    // The CHOC YouTube video is also titled Five-Finger Breathing.
    slug: 'five-finger-breathing-together',
  },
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
