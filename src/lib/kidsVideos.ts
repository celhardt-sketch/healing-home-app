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

const SHORT_DISCLAIMER =
  'Educational only, not therapy or a therapeutic relationship. In crisis, call or text 988. In an emergency, call 911.'

export const kidsVideos: KidsVideo[] = [
  {
    title: '5-4-3-2-1 Grounding',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      "A grounding game to do together. Notice 5 things you can see, 4 you can feel, 3 you can hear, 2 you can smell, and 1 you can taste (or one kind thing to say to yourself). It's okay to skip any step.",
    ageTag: 'All ages',
    duration: '1 min 33 sec',
    disclaimer: SHORT_DISCLAIMER,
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
    duration: '1 min 34 sec',
    disclaimer: SHORT_DISCLAIMER,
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
      'Trace a square together with a slow count of four: breathe in, hold, breathe out, hold. Holds are always optional. You can skip any part, and whatever you notice is okay.',
    ageTag: 'All ages',
    duration: '2 min 50 sec',
    disclaimer: SHORT_DISCLAIMER,
    fileUrl: '/videos/box-breathing.mp4',
    poster: '/videos/box-breathing-poster.jpg',
    portrait: true,
  },
  {
    title: 'Butterfly Hug',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'Cross your arms like butterfly wings and tap slowly, left and right, while breathing together. You can keep your eyes open, skip any part, or stop whenever you want. Whatever you notice is okay.',
    ageTag: 'All ages',
    duration: '2 min 45 sec',
    disclaimer: SHORT_DISCLAIMER,
    fileUrl: '/videos/butterfly-hug.mp4',
    poster: '/videos/butterfly-hug-poster.jpg',
    portrait: true,
  },
  {
    title: 'Feelings Thermometer',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'A check-in game to notice how big a feeling is, from 1 to 5, and pick a small helper together. All feelings are okay, and you can pause or skip anytime.',
    ageTag: 'All ages',
    duration: '2 min 35 sec',
    disclaimer: SHORT_DISCLAIMER,
    fileUrl: '/videos/feelings-thermometer.mp4',
    poster: '/videos/feelings-thermometer-poster.jpg',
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
    duration: '3 min 10 sec',
    disclaimer: SHORT_DISCLAIMER,
    fileUrl: '/videos/five-finger-breathing.mp4',
    poster: '/videos/five-finger-breathing-poster.jpg',
    portrait: true,
    slug: 'five-finger-breathing-together',
  },
  {
    title: 'Hot Cocoa Breathing',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'Cup your hands around a warm pretend mug of hot cocoa. Smell the cocoa as you breathe in, and gently cool it off as you breathe out. You can skip any part, and whatever you notice is okay.',
    ageTag: 'All ages',
    duration: '2 min 25 sec',
    disclaimer: SHORT_DISCLAIMER,
    fileUrl: '/videos/hot-cocoa-breathing.mp4',
    poster: '/videos/hot-cocoa-breathing-poster.jpg',
    portrait: true,
  },
  {
    title: 'My Cozy Spot',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'Imagine a cozy spot together using your senses: what you might see, hear, feel, and keep nearby. You can keep your eyes open, change any detail, or stop and look around the room anytime.',
    ageTag: 'All ages',
    duration: '3 min 9 sec',
    disclaimer: SHORT_DISCLAIMER,
    fileUrl: '/videos/my-cozy-spot.mp4',
    poster: '/videos/my-cozy-spot-poster.jpg',
    portrait: true,
  },
  {
    title: 'Squeeze and Let Go',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'A playful practice to do together: lemon hands, turtle shoulders, a silly face, a puppy tummy, and mud toes. Every squeeze is only a little one, and then we let go. You can skip any part, keep your eyes open, or stop, wiggle, and look around if anything feels uncomfortable. Whatever you notice is okay.',
    ageTag: 'All ages',
    duration: '1 min 56 sec',
    disclaimer: SHORT_DISCLAIMER,
    fileUrl: '/videos/squeeze-and-let-go.mp4',
    poster: '/videos/squeeze-and-let-go-poster.jpg',
    portrait: true,
  },
  {
    title: 'Wiggle and Freeze',
    source: 'The Healing Home Approach',
    channelName: 'The Healing Home Approach',
    channelUrl: '',
    description:
      'A playful movement game to do together: wiggle while the music plays, then freeze like a statue and notice your breath and body. You can make big or tiny wiggles, sit or stand, and pause or skip anytime.',
    ageTag: 'All ages',
    duration: '3 min 16 sec',
    disclaimer: SHORT_DISCLAIMER,
    fileUrl: '/videos/wiggle-and-freeze.mp4',
    poster: '/videos/wiggle-and-freeze-poster.jpg',
    portrait: true,
  },
]
