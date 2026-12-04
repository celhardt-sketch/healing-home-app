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

export type GrowthStepName = (typeof GROWTH_STEPS)[number]['name']
