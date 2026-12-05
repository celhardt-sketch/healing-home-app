import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Shield, BookOpen, Heart, Users, UserPlus,
  AlertTriangle, Sparkles, TrendingUp,
  Settings, RefreshCw, Brain, FileText, Printer,
  ChevronDown,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Navbar from '../components/Navbar'
import SafetyFooter from '../components/SafetyFooter'
import InstallAppModal from '../components/InstallAppModal'
import GrowthSequence from '../components/GrowthSequence'
import { CourseLinkList, KeepLearningCallout } from '../components/CourseLink'
import IconTile, { type IconTone } from '../components/IconTile'
import { useAuth } from '../contexts/AuthContext'
import { fetchHousehold } from '../lib/household'
import PageShell from '../components/PageShell'

interface DashboardCard {
  title: string
  description: string
  icon: LucideIcon
  href: string
  tone: IconTone
}

interface DashboardSection {
  section: string
  blurb: string
  icon: LucideIcon
  tone: IconTone
  cards: DashboardCard[]
}

const dashboardSections: DashboardSection[] = [
  {
    section: 'In the moment',
    blurb: 'Right-now tools for hard moments',
    icon: AlertTriangle,
    tone: 'navy',
    cards: [
      {
        title: 'Behavioral & Emotional First Aid',
        description: 'Immediate support for challenging moments with age-appropriate guidance',
        icon: AlertTriangle,
        href: '/crisis',
        tone: 'navy',
      },
      {
        title: 'Scripts Library',
        description: 'Trauma-informed response templates for everyday situations',
        icon: FileText,
        href: '/scripts',
        tone: 'purple',
      },
      {
        title: 'The Try Again Reset',
        description: 'A calm-time tool for practicing repair, building body awareness, and reinforcing identity',
        icon: RefreshCw,
        href: '/try-again',
        tone: 'green',
      },
      {
        title: 'Kids Regulation Tools',
        description: 'Short guided regulation videos your child can use with you',
        icon: Brain,
        href: '/kids-regulation',
        tone: 'navy',
      },
    ],
  },
  {
    section: 'Plan & track',
    blurb: 'Profiles and progress for each child',
    icon: Users,
    tone: 'green',
    cards: [
      {
        title: 'My Family Plan',
        description: 'Personalized profiles and strategies for each child',
        icon: Users,
        href: '/family-plan',
        tone: 'navy',
      },
      {
        title: 'My Learning Plan',
        description: 'Articles and tools you want to come back to for yourself. Private to this login.',
        icon: BookOpen,
        href: '/learning-plan',
        tone: 'purple',
      },
      {
        title: 'Growth Tracker',
        description: 'Log and celebrate your child\'s growth moments with positive reinforcement and weekly reflections',
        icon: TrendingUp,
        href: '/growth-tracker',
        tone: 'green',
      },
    ],
  },
  {
    section: 'Learn',
    blurb: 'Articles, videos, and printables',
    icon: BookOpen,
    tone: 'purple',
    cards: [
      {
        title: 'Learning Library',
        description: 'Psychoeducational content on trauma, attachment, and regulation',
        icon: BookOpen,
        href: '/learning',
        tone: 'purple',
      },
      {
        title: 'Printables Library',
        description: 'Downloadable visual schedules, charts, and tools',
        icon: Printer,
        href: '/printables',
        tone: 'green',
      },
    ],
  },
  {
    section: 'You',
    blurb: 'Care and regulation for you',
    icon: Heart,
    tone: 'green',
    cards: [
      {
        title: 'Caregiver Support',
        description: 'When you need support, self-care, and regulation tools',
        icon: Heart,
        href: '/caregiver-support',
        tone: 'purple',
      },
    ],
  },
  {
    section: 'Safety',
    blurb: 'Reporting and emergency resources',
    icon: Shield,
    tone: 'navy',
    cards: [
      {
        title: 'Mandated Reporter Guide',
        description: 'Essential guidance for responding to disclosures legally and safely',
        icon: Shield,
        href: '/mandated-reporter-guide',
        tone: 'navy',
      },
      {
        title: 'Safety & Help',
        description: 'Emergency resources and when to seek professional support',
        icon: Sparkles,
        href: '/safety-resources',
        tone: 'purple',
      },
    ],
  },
]

export default function Dashboard() {
  const { subscription } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [inviteAllowed, setInviteAllowed] = useState<boolean | null>(null)
  const canInvite = subscription.household_role !== 'co_caregiver' && inviteAllowed === true
  // Show the install card only after a successful Stripe payment (return from checkout).
  const [showInstall, setShowInstall] = useState(() => searchParams.get('subscription') === 'success')
  // Accordion: sections are collapsed on open; tapping one reveals its tools.
  const [openSection, setOpenSection] = useState<string | null>(null)

  const toggleSection = (name: string) =>
    setOpenSection((current) => (current === name ? null : name))

  // The account holder can invite one co-caregiver. Hide the shortcut for a
  // co-caregiver, and when that one seat is already filled or pending.
  useEffect(() => {
    if (subscription.household_role === 'co_caregiver') return
    let cancelled = false
    fetchHousehold()
      .then((summary) => {
        if (!cancelled) setInviteAllowed(summary.role === 'owner' && summary.can_invite)
      })
      .catch(() => {
        if (!cancelled) setInviteAllowed(false)
      })
    return () => {
      cancelled = true
    }
  }, [subscription.household_role])

  // Strip the checkout query params so the card doesn't reappear on refresh.
  useEffect(() => {
    if (searchParams.get('subscription') === 'success') {
      searchParams.delete('subscription')
      searchParams.delete('session_id')
      setSearchParams(searchParams, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <PageShell>
      <InstallAppModal
        open={showInstall}
        closeLabel="Continue to app"
        onClose={() => setShowInstall(false)}
      />
      <Navbar />

      <main id="main-content" tabIndex={-1} className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8 flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="handout-kicker mb-3">For caregivers</p>
            <h1 className="th-h1">Welcome back</h1>
            <span className="section-accent" aria-hidden="true" />
            <p className="text-muted mt-4 leading-relaxed">
              We walk alongside you as you navigate trauma, attachment, and emotional growth with the children in your care.
            </p>
          </div>
          <img
            src="/images/clipart/house-lit-window.webp"
            alt="Illustrated house at night with a warm lit window"
            width="160"
            height="160"
            loading="lazy"
            decoding="async"
            className="h-24 w-24 shrink-0 object-contain md:h-40 md:w-40"
          />
        </div>

        {canInvite && (
          <div className="mb-8 max-w-3xl">
            <Link to="/account#caregivers" className="btn-primary w-full sm:w-auto">
              <UserPlus className="w-5 h-5" aria-hidden="true" />
              Invite a caregiver
            </Link>
            <p className="text-sm text-muted mt-2">
              Share child plans with one other adult in your home.
            </p>
          </div>
        )}

        <GrowthSequence />

        {/* Five collapsible sections — tap a button to reveal its tools. */}
        <div className="space-y-4 mb-8 max-w-3xl">
          {dashboardSections.map((group) => {
            const isOpen = openSection === group.section
            const panelId = `section-panel-${group.section.replace(/\s+/g, '-').toLowerCase()}`
            return (
              <section key={group.section}>
                <button
                  onClick={() => toggleSection(group.section)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="w-full flex items-center gap-4 bg-white rounded-xl p-6 border border-hairline shadow-sm hover:shadow-md transition-shadow text-left"
                >
                  <IconTile icon={group.icon} tone={group.tone} />
                  <div className="flex-1 min-w-0">
                    <h2 className="th-h3">{group.section}</h2>
                    <p className="text-sm text-charcoal-80 truncate">{group.blurb}</p>
                  </div>
                  <ChevronDown
                    className={`w-6 h-6 text-charcoal-70 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isOpen && (
                  <div id={panelId} className="grid sm:grid-cols-2 gap-4 mt-4 px-1">
                    {group.cards.map((card) => (
                      <Link
                        key={card.title}
                        to={card.href}
                        className="bg-white rounded-xl p-6 border border-hairline hover:shadow-md transition-shadow group"
                      >
                        <IconTile icon={card.icon} tone={card.tone} className="mb-4" />
                        <h3 className="th-h3 group-hover:text-slate-blue transition-colors mb-1">
                          {card.title}
                        </h3>
                        <p className="text-sm text-charcoal-80">{card.description}</p>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )
          })}
        </div>

        <KeepLearningCallout className="mb-6" />

        <CourseLinkList />

        {/* Account */}
        <Link
          to="/account"
          className="inline-flex items-center gap-2 text-sm text-charcoal-70 hover:text-slate-blue transition-colors"
        >
          <Settings className="w-4 h-4" /> Account Settings
        </Link>
      </main>

      <SafetyFooter />
    </PageShell>
  )
}
