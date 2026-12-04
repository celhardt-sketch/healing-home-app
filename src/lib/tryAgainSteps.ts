export interface TryAgainStep {
  title: string
  instruction: string
  prompt: string
  affirmation: string
}

export interface TryAgainSection {
  section: string
  content: string
}

export const DEFAULT_TRY_AGAIN_STEPS: TryAgainStep[] = [
  {
    title: 'Take a Breath',
    instruction: "Let's start by taking three deep breaths together. In through your nose... out through your mouth. You're safe.",
    prompt: 'Can you feel your body getting a little calmer?',
    affirmation: 'Great job noticing how your body feels.',
  },
  {
    title: 'Name What Happened',
    instruction: "Something happened that didn't go the way we wanted. That's okay. Everyone makes mistakes. Let's think about what happened.",
    prompt: 'Can you tell me (or think about) what happened?',
    affirmation: 'Thank you for being honest. That takes courage.',
  },
  {
    title: 'Check Your Body',
    instruction: 'When big feelings come, our bodies feel them too. Maybe tight fists, a fast heart, a hot face, or a tummy ache.',
    prompt: 'Where do you feel it in your body right now?',
    affirmation: 'Your body is giving you important information. Listening to it is a strength.',
  },
  {
    title: 'Name the Feeling',
    instruction: 'Feelings are not good or bad. They are information. Angry, sad, scared, frustrated, embarrassed, confused: all of these are real and valid.',
    prompt: 'What feeling was biggest for you?',
    affirmation: 'All feelings are welcome here. You are more than your hardest moment.',
  },
  {
    title: 'Think About What You Needed',
    instruction: 'Behind every big behavior is an unmet need. Maybe you needed space, help, fairness, connection, or to feel safe.',
    prompt: 'What did you really need in that moment?',
    affirmation: "Knowing what you need is a powerful skill. You're learning it.",
  },
  {
    title: 'Try Again',
    instruction: "Now that you know what happened, what you felt, and what you needed, let's think about what you could do differently next time.",
    prompt: "What's one thing you could try next time?",
    affirmation: "That's a great plan. Trying again is what brave people do.",
  },
  {
    title: 'Remember Who You Are',
    instruction: 'Mistakes do not define you. You are kind, capable, and growing. This moment does not erase everything good about you.',
    prompt: 'Can you tell me one thing you like about yourself?',
    affirmation: 'You are loved. You are enough. You are more than this moment.',
  },
]

export function parseTryAgainSections(sections: TryAgainSection[]): TryAgainStep[] {
  const parsed: TryAgainStep[] = []
  for (let i = 1; i <= 20; i++) {
    const title = sections.find((s) => s.section === `step_${i}_title`)?.content
    const instruction = sections.find((s) => s.section === `step_${i}_instruction`)?.content
    const prompt = sections.find((s) => s.section === `step_${i}_prompt`)?.content
    const affirmation = sections.find((s) => s.section === `step_${i}_affirmation`)?.content
    if (title && instruction) {
      parsed.push({ title, instruction, prompt: prompt || '', affirmation: affirmation || '' })
    }
  }
  return parsed
}
