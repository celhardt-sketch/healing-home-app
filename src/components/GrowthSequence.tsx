export const GROWTH_STEPS = [
  {
    name: 'Calm',
    line: 'Settle your own body first. A calm adult can help a child borrow calm.',
  },
  {
    name: 'Think',
    line: 'Once you are steadier, make room to reflect. What might this behavior be telling me?',
  },
  {
    name: 'Choose',
    line: 'Explore what to do instead. Name one better choice, together.',
  },
  {
    name: 'Grow',
    line: 'Practice the new skill. Small repetitions tend to build new pathways over time.',
  },
  {
    name: 'Restore',
    line: 'Repair and return to belonging. Mistakes can be repaired, and love remains.',
  },
] as const

export function GrowthStepMark({ name }: { name: (typeof GROWTH_STEPS)[number]['name'] }) {
  return (
    <span className="growth-step-mark ml-2 inline-flex items-center align-middle rounded-full bg-slate-blue px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
      {name}
    </span>
  )
}

export default function GrowthSequence() {
  return (
    <section aria-labelledby="growth-sequence-title" className="growth-sequence bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-8">
      <p className="handout-kicker inline-flex items-center rounded-full bg-slate-blue px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
        For caregivers
      </p>
      <h2 id="growth-sequence-title" className="text-2xl font-bold font-heading text-slate-blue mt-3">
        Your Healing Home Growth Sequence™
      </h2>
      <span className="section-accent mt-2 block h-[3px] w-10 bg-growth-green-dark" aria-hidden="true" />
      <p className="text-charcoal-80 mt-3 mb-5 leading-relaxed">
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
              <p className="text-charcoal-80 leading-relaxed">{step.line}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 font-heading italic text-slate-blue">Regulation before reason.</p>
    </section>
  )
}
