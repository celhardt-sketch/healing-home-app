import type { GrowthStepName } from '../lib/growthSequence'

export default function GrowthStepMark({ name }: { name: GrowthStepName }) {
  return (
    <span className="growth-step-mark ml-2 inline-flex items-center align-middle rounded-full bg-slate-blue px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
      {name}
    </span>
  )
}
