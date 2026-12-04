import { GROWTH_STEPS } from '../lib/growthSequence'
import SaveToPlanButton from './SaveToPlanButton'

export default function GrowthSequence() {
  return (
    <section id="growth-sequence" aria-labelledby="growth-sequence-title" className="growth-sequence bg-white rounded-xl border border-hairline shadow-sm p-6 mb-8">
      <p className="handout-kicker">For caregivers</p>
      <h2 id="growth-sequence-title" className="th-h2 mt-3">
        Your Healing Home Growth Sequence™
      </h2>
      <span className="section-accent" aria-hidden="true" />
      <p className="text-muted mt-3 mb-5 leading-relaxed">
        Five gentle steps back toward calm and connection. Start wherever you are.
      </p>
      <ol className="space-y-4">
        {GROWTH_STEPS.map((step, index) => (
          <li key={step.name} className="flex items-start gap-3">
            <span
              className="w-8 h-8 rounded-full bg-slate-blue text-white text-sm font-semibold flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <div>
              <p className="font-heading font-bold text-slate-blue">{step.name}</p>
              <p className="text-muted leading-relaxed">{step.line}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="takeaway-line mt-5">Regulation before reason.</p>
      <SaveToPlanButton
        className="btn-primary mt-5"
        item={{
          type: 'growthSequence',
          id: 'growth-sequence',
          title: 'Your Healing Home Growth Sequence',
          route: '/dashboard#growth-sequence',
        }}
      />
    </section>
  )
}
