import { ExternalLink } from 'lucide-react'
import { COURSE_SITE, COURSES, LOGIN_NOTE, type CourseKey } from '../lib/courses'

export default function CourseLink({
  course,
  note,
}: {
  course: CourseKey
  note: string
}) {
  const item = COURSES[course]
  return (
    <aside className="surface-card p-5 mb-6">
      <p className="handout-kicker">Courses</p>
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex items-start gap-3 group"
      >
        <span className="min-w-0">
          <span className="block font-heading font-bold text-slate-blue group-hover:underline">{item.title}</span>
          <span className="block text-sm text-muted mt-1 leading-relaxed">{note}</span>
        </span>
        <ExternalLink className="w-4 h-4 text-slate-blue shrink-0 mt-1" aria-hidden="true" />
      </a>
      <p className="text-[13px] leading-5 text-muted mt-3">{LOGIN_NOTE}</p>
    </aside>
  )
}

const dashboardCourses: { course: CourseKey; note: string }[] = [
  { course: 'calming', note: 'For First Aid, scripts, and the family safety plan.' },
  { course: 'restorative', note: 'For The Try Again Reset.' },
  { course: 'core', note: 'For the Learning Library.' },
  { course: 'changing', note: 'For Caregiver Support.' },
]

export function KeepLearningCallout({ className = '' }: { className?: string }) {
  return (
    <aside className={`surface-card p-6 max-w-3xl ${className}`}>
      <p className="text-charcoal-80 leading-relaxed mb-4">Go deeper with our self-paced courses.</p>
      <a
        href={COURSE_SITE}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-primary"
      >
        Keep Learning
        <ExternalLink className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </aside>
  )
}

export function CourseLinkList() {
  return (
    <aside className="surface-card p-6 mb-6 max-w-3xl">
      <p className="handout-kicker">Courses</p>
      <h2 className="th-h3 mt-3">Keep learning with the courses</h2>
      <ul className="mt-4 space-y-4">
        {dashboardCourses.map(({ course, note }) => {
          const item = COURSES[course]
          return (
            <li key={course}>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 group"
              >
                <span className="min-w-0">
                  <span className="block font-heading font-bold text-slate-blue group-hover:underline">{item.title}</span>
                  <span className="block text-sm text-muted mt-0.5">{note}</span>
                </span>
                <ExternalLink className="w-4 h-4 text-slate-blue shrink-0 mt-1" aria-hidden="true" />
              </a>
            </li>
          )
        })}
      </ul>
      <p className="text-[13px] leading-5 text-muted mt-4">{LOGIN_NOTE}</p>
    </aside>
  )
}
