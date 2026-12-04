import { Heart, Wind, Eye, Music, Hand, Timer, type LucideIcon } from 'lucide-react'

export interface RegulateTechnique {
  id: string
  title: string
  icon: LucideIcon
  color: string
  duration: string
  description: string
  steps: string[]
  tip: string
}

export const techniques: RegulateTechnique[] = [
  {
    id: 'box-breathing',
    title: 'Box Breathing',
    icon: Wind,
    color: 'bg-sky-blue/20 text-slate-blue',
    duration: '2 min',
    description: 'A simple, powerful breathing technique used by first responders and therapists to calm the nervous system quickly.',
    steps: [
      'Breathe IN slowly for 4 counts',
      'HOLD your breath for 4 counts',
      'Breathe OUT slowly for 4 counts',
      'HOLD empty for 4 counts',
      'Repeat 4 times',
    ],
    tip: 'Place one hand on your chest and one on your belly. Focus on the belly hand rising and falling.',
  },
  {
    id: '5-4-3-2-1',
    title: '5-4-3-2-1 Grounding',
    icon: Eye,
    color: 'bg-healing-purple/10 text-healing-purple-ink',
    duration: '3 min',
    description: 'Engage your senses to bring you back to the present moment when anxiety or overwhelm takes over.',
    steps: [
      'Name 5 things you can SEE',
      'Name 4 things you can TOUCH',
      'Name 3 things you can HEAR',
      'Name 2 things you can SMELL',
      'Name 1 thing you can TASTE',
    ],
    tip: 'Take your time with each step. Really notice each sensation.',
  },
  {
    id: 'butterfly-hug',
    title: 'Butterfly Hug',
    icon: Heart,
    color: 'bg-growth-green/10 text-growth-green-ink',
    duration: '2 min',
    description: 'A gentle self-hug with slow, alternating taps. You can try it when you want a steady rhythm, and you can stop any time.',
    steps: [
      'If it feels okay, cross your arms over your chest and rest your hands on your shoulders',
      'You can tap one side, then the other, at a slow rhythm',
      'Keep the taps light. There is no need to tap hard',
      'Close your eyes only if that feels comfortable. Eyes open is fine too',
      'Continue for as long as it feels helpful, or stop whenever you want',
    ],
    tip: 'This is an invitation, not a task. If it does not feel good, you can stop and choose another tool.',
  },
  {
    id: 'cold-water',
    title: 'Cold Water Reset',
    icon: Hand,
    color: 'bg-sky-blue/20 text-slate-blue',
    duration: '1 min',
    description: 'The mammalian dive reflex immediately lowers heart rate and activates the parasympathetic nervous system.',
    steps: [
      'Hold cold water in cupped hands',
      'Splash cold water on your face',
      'Or hold ice cubes in your hands',
      'Or press a cold cloth to your neck',
      'Breathe slowly while the cold resets your system',
    ],
    tip: 'This is the fastest way to interrupt a fight-or-flight response.',
  },
  {
    id: 'body-scan',
    title: 'Quick Body Scan',
    icon: Timer,
    color: 'bg-healing-purple/10 text-healing-purple-ink',
    duration: '3 min',
    description: 'Notice where you are holding tension and consciously release it, one body part at a time.',
    steps: [
      'Start at the top of your head. Notice any tension. Release it.',
      'Move to your forehead, jaw, neck. Soften.',
      'Notice your shoulders. Drop them away from your ears.',
      'Check your hands. Unclench your fists.',
      'Scan down to your belly, legs, feet. Let go.',
    ],
    tip: 'Caregiver nervous systems matter too. You cannot pour from an empty cup.',
  },
  {
    id: 'music',
    title: 'Music Reset',
    icon: Music,
    color: 'bg-growth-green/10 text-growth-green-ink',
    duration: '5 min',
    description: 'Music directly impacts the nervous system. Use it intentionally to shift your state.',
    steps: [
      'Put on headphones if possible',
      'Choose a song that grounds you (not sad, not high-energy)',
      'Close your eyes',
      'Focus on one instrument or the singer\'s voice',
      'Let the rhythm regulate your breathing',
    ],
    tip: 'Build a "regulation playlist" ahead of time so it\'s ready when you need it.',
  },
]
