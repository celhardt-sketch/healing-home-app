import type { LucideIcon } from 'lucide-react'

const tones = {
  navy: 'bg-navy-tint text-slate-blue',
  green: 'bg-green-tint text-green-deep',
  purple: 'bg-purple-tint text-purple-deep',
} as const

export type IconTone = keyof typeof tones

export default function IconTile({
  icon: Icon,
  tone = 'navy',
  className = '',
}: {
  icon: LucideIcon
  tone?: IconTone
  className?: string
}) {
  return (
    <div className={`tile-icon inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tones[tone]} ${className}`}>
      <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
    </div>
  )
}
