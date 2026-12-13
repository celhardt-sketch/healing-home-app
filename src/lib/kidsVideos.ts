// Kid-facing regulation videos that ship with the app. Extra videos can still
// be added in Admin.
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
  /** Cover shown before play. A still from the opening title. */
  poster?: string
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
    poster: '/videos/grounding-54321-poster.jpg',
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
    poster: '/videos/body-scan-poster.jpg',
    portrait: true,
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
    poster: '/videos/box-breathing-poster.jpg',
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
    poster: '/videos/five-finger-breathing-poster.jpg',
    portrait: true,
    slug: 'five-finger-breathing-together',
  },
  {
    title: 'Squeeze and Let Go',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'A playful practice to do together: lemon hands, turtle shoulders, a silly face, a puppy tummy, and mud toes. Every squeeze is only a little one, and then we let go. You can skip any part, keep your eyes open, or stop, wiggle, and look around if anything feels uncomfortable. Whatever you notice is okay.',
    ageTag: 'All ages',
    duration: '2 min 3 sec',
    disclaimer:
      'Educational only, not therapy or a therapeutic relationship. In crisis, call or text 988. In an emergency, call 911.',
    fileUrl: '/videos/squeeze-and-let-go.mp4',
    poster: '/videos/squeeze-and-let-go-poster.jpg',
    portrait: true,
  },
]
