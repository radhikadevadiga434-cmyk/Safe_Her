import Link from 'next/link'
import { cn } from '@/lib/utils'

type FeatureTileProps = {
  href: string
  title: string
  description: string
  icon: React.ElementType
  tone?: 'purple' | 'red' | 'blue' | 'green'
}

const TONES = {
  purple: 'bg-primary/20 text-ring',
  red: 'bg-sos/15 text-sos',
  blue: 'bg-sky-400/15 text-sky-300',
  green: 'bg-success/15 text-success',
}

export function FeatureTile({ href, title, description, icon: Icon, tone = 'purple' }: FeatureTileProps) {
  return (
    <Link
      href={href}
      className="flex min-h-32 flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-ring/50 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className={cn('flex size-11 items-center justify-center rounded-xl', TONES[tone])} aria-hidden="true">
        <Icon className="size-5" />
      </span>
      <span>
        <span className="block font-semibold leading-snug">{title}</span>
        <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{description}</span>
      </span>
    </Link>
  )
}
