export const COURSE_SITE = 'https://learn.elhardtfamilywellness.com'

export const LOGIN_NOTE = 'The app and the courses use separate logins.'

export const COURSES = {
  calming: {
    id: 18,
    title: 'Calming the Storm: Crisis Tools for Parents™',
    href: `${COURSE_SITE}/courses/18`,
  },
  restorative: {
    id: 16,
    title: 'Restorative Discipline for Trauma™',
    href: `${COURSE_SITE}/courses/16`,
  },
  core: {
    id: 15,
    title: 'The Healing Home Approach™ Core Course',
    href: `${COURSE_SITE}/courses/15`,
  },
  changing: {
    id: 17,
    title: 'Changing Places: Understanding the Why and Where of Foster Care Disruptions™',
    href: `${COURSE_SITE}/courses/17`,
  },
} as const

export type CourseKey = keyof typeof COURSES

const MODULES = {
  science: 'The Science of Trauma, Safety, and Growth',
  adult: 'Adult Regulation as Leadership',
  beneath: 'Seeing Beneath Behavior',
  boundaries: 'Boundaries as Love',
  relationship: 'Relationship as the Healing Vehicle',
  identity: 'Guiding Growth and Identity',
} as const

// Exact article titles. Unlisted articles stay untagged when the module is not clear.
export const ARTICLE_MODULES: Record<string, string> = {
  'Regulation Before Reason: Why Logic Fails in Crisis': MODULES.science,
  'What Fight, Flight, Freeze Really Looks Like in Foster and Adopted Children': MODULES.science,
  'Why Elopement Is a Nervous System Response, Not Defiance': MODULES.science,
  "The Difference Between Can't and Won't": MODULES.beneath,
  'The Skill Behind the Behavior: What Is Missing?': MODULES.beneath,
  'When Lying Is a Survival Strategy': MODULES.beneath,
  'Why Control Battles Escalate So Quickly': MODULES.boundaries,
  'Natural Consequences vs. Punishment': MODULES.boundaries,
  'What Attachment Protest Really Means': MODULES.relationship,
  'Repairing After Conflict: The Most Important Attachment Skill': MODULES.relationship,
  'Why Pushing You Away May Be a Test of Safety': MODULES.relationship,
  'Building Secure Attachment After Multiple Placements': MODULES.relationship,
  "When 'I Hate You' Really Means 'I'm Afraid'": MODULES.relationship,
  'Teaching Accountability Without Shame': MODULES.identity,
  "You Cannot Regulate a Child You're Escalated With": MODULES.adult,
  'Recognizing Burnout Before It Turns Into Resentment': MODULES.adult,
}
