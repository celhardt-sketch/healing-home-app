import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight, Shield, BookOpen, Heart, Users, ClipboardList,
  FileText, Phone, Printer, CheckCircle, Sparkles
} from 'lucide-react'
import SafetyFooter from '../components/SafetyFooter'
import IconTile, { type IconTone } from '../components/IconTile'
import { usePublicPlans, isClassicMonthly, planIntervalLabel } from '../lib/plans'
import { checkPromoCode, rememberPromoFromSearch, storedPromoCode, type PromoCheck } from '../lib/promoCode'
import PageShell from '../components/PageShell'

const PRICE = '$9.99'

const included = [
  'First Aid, Scripts, and in-the-moment tools',
  'Learning Library, Printables, and Family Plan',
  'Caregiver support and safety resources',
  'New content added regularly',
]

const features = [
  {
    icon: Shield,
    title: 'Behavioral & Emotional First Aid',
    description: 'Immediate, step-by-step support during challenging moments, with age-appropriate guidance tailored to your child\'s needs.',
    tone: 'navy' as IconTone,
  },
  {
    icon: FileText,
    title: 'Scripts Library',
    description: 'Trauma-informed response templates for everyday situations, so you always know what to say when it matters most.',
    tone: 'purple' as IconTone,
  },
  {
    icon: BookOpen,
    title: 'Learning Library',
    description: 'Psychoeducational content on trauma, attachment, and regulation that translates clinical insights into practical understanding.',
    tone: 'purple' as IconTone,
  },
  {
    icon: Users,
    title: 'My Family Plan',
    description: 'Personalized profiles and strategies for each child in your care, keeping everything organized in one place.',
    tone: 'navy' as IconTone,
  },
  {
    icon: Heart,
    title: 'Caregiver Support',
    description: 'Self-care tools and regulation exercises for when you need to fill your own cup before you can pour into others.',
    tone: 'green' as IconTone,
  },
  {
    icon: ClipboardList,
    title: 'Mandated Reporter Guide',
    description: 'Clear, compassionate guidance for responding to disclosures legally and safely, with step-by-step protocols.',
    tone: 'navy' as IconTone,
  },
  {
    icon: Printer,
    title: 'Printables Library',
    description: 'Downloadable visual schedules, emotion charts, and regulation tools you can print and use at home.',
    tone: 'green' as IconTone,
  },
  {
    icon: Phone,
    title: 'Safety & Help Resources',
    description: 'Emergency contacts, crisis hotlines, and guidance for knowing when to seek professional support.',
    tone: 'purple' as IconTone,
  },
]

const audiences = [
  {
    icon: Users,
    title: 'Foster & Adoptive Caregivers',
    description: 'Navigating the complexities of caring for children with trauma histories, attachment challenges, and behavioral needs that traditional parenting advice does not address.',
    tone: 'navy' as IconTone,
  },
  {
    icon: Heart,
    title: 'Kinship Caregivers',
    description: 'Family members stepping in to provide stability and love, often with little preparation and needing practical, accessible tools to support the children in their care.',
    tone: 'green' as IconTone,
  },
  {
    icon: Sparkles,
    title: 'Professionals & Advocates',
    description: 'Therapists, caseworkers, teachers, and medical providers who support caregivers and want clinically grounded resources to recommend and use alongside their work.',
    tone: 'purple' as IconTone,
  },
]

const reasons = [
  'Clinically informed tools created by a child development specialist and therapist',
  'Designed specifically for foster, adoptive, and kinship caregivers',
  'Practical, actionable strategies you can use in real time',
  'Grounded in attachment theory and trauma-informed principles',
  'Created by someone who has walked this path as a foster and adoptive caregiver',
  'Continuously updated with new content and resources',
]

export default function LandingPage() {
  const navigate = useNavigate()
  const plans = usePublicPlans()
  const classic = isClassicMonthly(plans)
  const trialPlan = plans.find((plan) => plan.trial_days > 0)
  const familyTrial = Boolean(trialPlan)
  const trialDays = trialPlan?.trial_days ?? 0
  const { search } = useLocation()
  const [promoOffer, setPromoOffer] = useState<PromoCheck | null>(null)

  useEffect(() => {
    rememberPromoFromSearch(search)
    const code = storedPromoCode()
    let cancelled = false
    const pending = code ? checkPromoCode(code) : Promise.resolve(null)
    pending.then((result) => {
      if (!cancelled) setPromoOffer(result && result.valid ? result : null)
    }).catch(() => {
      if (!cancelled) setPromoOffer(null)
    })
    return () => {
      cancelled = true
    }
  }, [search])

  return (
    <PageShell>
      {/* Nav */}
      <nav className="bg-white/90 backdrop-blur-sm border-b border-hairline sticky top-[var(--public-help-strip-height)] z-50">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="The Healing Home Approach" className="h-14 w-auto" />
            <div>
              <p className="text-lg font-bold text-slate-blue leading-tight font-heading">
                The Healing Home Approach
              </p>
              <p className="text-[13px] leading-5 text-muted">by Elhardt Family Wellness</p>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/disclaimer')}
              className="text-sm font-medium text-charcoal hover:text-slate-blue transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate('/disclaimer', { state: { register: true } })}
              className="btn-primary px-4"
            >
              Sign Up
            </button>
          </div>
        </div>
      </nav>

      <main id="main-content" tabIndex={-1}>
      {/* Hero */}
      <section className="bg-paper">
        <div className="container mx-auto px-4 py-8 md:py-14">
        <div className="max-w-5xl flex items-start gap-4 md:gap-10">
        <div className="max-w-3xl min-w-0">
          <span className="handout-kicker mb-4">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            Trauma-Informed Caregiver Support
          </span>
          <h1 className="th-h1 mt-4">
            Breaking Cycles.{' '}
            <span className="text-slate-blue">Healing Hearts.</span>
          </h1>
          <span className="section-accent mb-4" aria-hidden="true" />
          <p className="text-base text-muted mb-6 max-w-2xl leading-relaxed">
            A comprehensive digital companion for foster, adoptive, and kinship caregivers.
            Practical tools and trauma-informed guidance to help you navigate the beautiful,
            complex journey of caring for children who have experienced adversity.
          </p>
          <div className="flex flex-wrap gap-3 mb-6">
            <button
              onClick={() => navigate('/disclaimer', { state: { register: true } })}
              className="btn-primary"
            >
              Sign Up <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/disclaimer')}
              className="btn-secondary"
            >
              Sign In
            </button>
          </div>
          {promoOffer && (
            <div id="saved-promo" className="mb-4 max-w-xl rounded-xl bg-sky-blue-bg border border-sky-blue/40 px-4 py-3 text-left">
              <p className="text-sm font-semibold text-slate-blue">Your code {promoOffer.code} is saved.</p>
              <p className="text-sm text-charcoal mt-1">{promoOffer.message}</p>
            </div>
          )}
          <p className={`inline-flex items-center gap-2 text-sm font-medium text-charcoal-80 bg-white/70 backdrop-blur border border-gray-100 rounded-full px-4 py-1.5 ${familyTrial ? 'mb-3' : 'mb-6'}`}>
            <span className="text-slate-blue font-bold">
              {classic || plans.some((plan) => plan.id === 'monthly') ? `${PRICE}/month` : `${plans[0].amount_display}/${planIntervalLabel(plans[0])}`}
            </span>
            {!familyTrial && (
              <span className="text-charcoal-70">&middot; cancel anytime</span>
            )}
          </p>
          {familyTrial && (
            <p className="text-sm text-growth-green-ink mb-6 max-w-xl leading-relaxed">
              Start your {trialDays}-day free trial. Your card is saved today and charged when the trial ends unless you cancel.
            </p>
          )}
          <p className="th-caption">
            Created by Courtney Snyder Elhardt, MS, MA, LPC. Child Development Specialist, Therapist, and Foster/Adoptive Caregiver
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
        </div>
      </section>

      {/* Built for Caregivers */}
      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4">
          <div className="text-center mb-6">
            <h2 className="th-h2 mb-3">
              Built for Caregivers Who Need More Than Generic Advice
            </h2>
            <span className="section-accent mx-auto" aria-hidden="true" />
            <p className="text-charcoal-80 max-w-2xl mx-auto">
              Parenting children who have experienced trauma requires a different approach.
              This app was designed for the unique challenges you face every day.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {audiences.map((a) => (
              <div key={a.title} className="surface-card p-6 text-center">
                <IconTile icon={a.icon} tone={a.tone} className="mx-auto mb-4" />
                <h3 className="th-h3 mb-3">{a.title}</h3>
                <p className="text-sm text-charcoal-80 leading-relaxed">{a.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4">
          <div className="text-center mb-6">
            <h2 className="th-h2 mb-3">
              Everything You Need, Right When You Need It
            </h2>
            <span className="section-accent mx-auto" aria-hidden="true" />
            <p className="text-charcoal-80 max-w-2xl mx-auto">
              From hard moments to quiet learning, this app walks alongside you through every part of the caregiving journey.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {features.map((f) => (
              <div key={f.title} className="surface-card p-6">
                <IconTile icon={f.icon} tone={f.tone} className="mb-4" />
                <h3 className="th-h3 mb-2">{f.title}</h3>
                <p className="text-sm text-charcoal-80 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Section */}
      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="th-h2 mb-4">
                Why The Healing Home Approach?
              </h2>
              <span className="section-accent mb-4" aria-hidden="true" />
              <p className="text-charcoal-80 mb-8 leading-relaxed">
                This is not another generic parenting app. Every tool, script, and resource was created
                from the intersection of clinical expertise and lived experience as a foster and adoptive caregiver.
                We understand the weight you carry, and we built this to lighten it.
              </p>
              <ul className="space-y-3">
                {reasons.map((r) => (
                  <li key={r} className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-green-deep shrink-0 mt-0.5" strokeWidth={2} />
                    <span className="text-sm text-charcoal-80">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="surface-card p-6">
              <div className="text-center mb-6">
                <img
                  src="/images/clipart/cupped-hands.webp"
                  alt="Illustrated cupped hands"
                  width="128"
                  height="128"
                  loading="lazy"
                  decoding="async"
                  className="mx-auto mb-4 h-24 w-24 object-contain md:h-32 md:w-32"
                />
                <h4 className="font-heading font-bold text-charcoal">Courtney Snyder Elhardt, MS, MA, LPC</h4>
              </div>
              <blockquote className="takeaway-line border-l-2 border-green-deep pl-4">
                "I created this app because I know what it is like to be in the thick of it, holding
                a dysregulated child, wondering if you are doing enough, searching for answers at 2 AM.
                You deserve tools that meet you where you are, with compassion and clinical depth.
                This is the resource I wish I had from day one."
              </blockquote>
              <div className="flex flex-wrap gap-2 mt-4 justify-center">
                {['Child Development Specialist', 'Therapist', 'Psychoeducator', 'Foster/Adoptive Caregiver'].map((t) => (
                  <span key={t} className="text-xs bg-sky-blue-bg text-slate-blue px-3 py-1 rounded-full font-medium">{t}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      {classic ? (
      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4 max-w-lg">
          <div className="text-center mb-6">
            <h2 className="th-h2 mb-3">Simple, honest pricing</h2>
            <p className="text-muted">One membership, full access. No tiers, no surprises.</p>
          </div>
          <div className="rounded-xl bg-white border border-hairline shadow-sm overflow-hidden">
            <div className="bg-slate-blue p-6 text-center text-white">
              <div className="flex items-end justify-center gap-1">
                <span className="text-5xl font-bold font-heading">{PRICE}</span>
                <span className="text-lg text-white/85 mb-1">/month</span>
              </div>
              <p className="text-sm text-white/85 mt-1">Cancel anytime</p>
            </div>
            <div className="p-8">
              <ul className="space-y-3 mb-8">
                {included.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-green-deep shrink-0 mt-0.5" strokeWidth={2} />
                    <span className="text-sm text-charcoal-80">{item}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate('/disclaimer', { state: { register: true } })}
                className="btn-primary w-full"
              >
                Sign Up <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
      ) : (
      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center mb-6">
            <h2 className="th-h2 mb-3">Simple, honest pricing</h2>
            <p className={`max-w-2xl mx-auto ${familyTrial ? 'text-growth-green-ink' : 'text-charcoal-80'}`}>
              {familyTrial
                ? `New families get one ${trialDays}-day free trial on a family plan. Your card is saved today and charged when the trial ends unless you cancel.`
                : 'Every plan includes the full app. Cancel anytime.'}
            </p>
          </div>
          <div className={`grid gap-6 max-w-5xl mx-auto ${plans.length >= 3 ? 'md:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-2'}`}>
            {plans.map((plan) => (
              <div key={plan.id} className="rounded-xl bg-white border border-hairline shadow-sm overflow-hidden flex flex-col">
                <div className={`p-6 text-center text-white ${plan.group === 'professional' ? 'bg-purple-deep' : 'bg-slate-blue'}`}>
                  <p className="text-sm font-medium text-white/85 mb-2">
                    {plan.group === 'professional' ? 'For professionals' : 'For families'}
                  </p>
                  <h4 className="text-2xl font-bold font-heading">{plan.name}</h4>
                  <div className="flex items-end justify-center gap-1 mt-3">
                    <span className="text-5xl font-bold font-heading">{plan.amount_display}</span>
                    <span className="text-lg text-white/85 mb-1">/{planIntervalLabel(plan)}</span>
                  </div>
                  <p className="text-sm text-white/85 mt-2">
                    {plan.trial_days > 0 ? `${plan.trial_days}-day free trial. Card saved today, charged when the trial ends unless you cancel.` : plan.group === 'professional' ? 'Billed once a year' : 'Cancel anytime'}
                  </p>
                </div>
                <div className="p-8 flex-1 flex flex-col">
                  <p className="text-sm text-charcoal-80 mb-4">{plan.description}</p>
                  {plan.id === 'annual' && (
                    <p className="text-sm text-charcoal-70 mb-4">Saves about $21 compared with paying monthly.</p>
                  )}
                  <ul className="space-y-3 mb-8">
                    {included.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-deep shrink-0 mt-0.5" strokeWidth={2} />
                        <span className="text-sm text-charcoal-80">{item}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => navigate('/disclaimer', { state: { register: true } })}
                    className="btn-primary mt-auto w-full"
                  >
                    Sign Up <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* CTA */}
      <section className="py-8 md:py-12 text-center">
        <div className="container mx-auto px-4 max-w-2xl">
          <h2 className="th-h2 mb-4">
            You Don't Have to Do This Alone
          </h2>
          <p className="text-charcoal-80 mb-8 leading-relaxed">
            The Healing Home Approach gives you the tools, scripts, and knowledge to show up with
            confidence and compassion, even on the hardest days.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <button
              onClick={() => navigate('/disclaimer', { state: { register: true } })}
              className="btn-primary"
            >
              Sign Up <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate('/disclaimer')}
              className="btn-secondary"
            >
              Already Have Access? Sign In
            </button>
          </div>
        </div>
      </section>
      </main>

      <SafetyFooter />
    </PageShell>
  )
}
