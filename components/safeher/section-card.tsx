import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SectionCard({
  title,
  description,
  children,
  className,
  headingLevel = 2,
}: {
  title?: string
  description?: string
  children: React.ReactNode
  className?: string
  headingLevel?: 2 | 3
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <section className={cn('rounded-2xl border border-border bg-card p-4', className)}>
      {title ? <Heading className="text-base font-bold">{title}</Heading> : null}
      {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
      <div className={cn(title || description ? 'mt-3' : undefined)}>{children}</div>
    </section>
  )
}

export function LinkRow({
  href,
  icon,
  label,
  description,
  external,
}: {
  href: string
  icon: React.ReactNode
  label: string
  description?: string
  external?: boolean
}) {
  const content = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-ring [&_svg]:size-5" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {description ? <span className="block text-sm text-muted-foreground">{description}</span> : null}
      </span>
      <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
    </>
  )
  const className =
    'flex min-h-14 items-center gap-3 rounded-xl py-2 transition-colors hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
  return external ? (
    <a href={href} className={className}>
      {content}
    </a>
  ) : (
    <Link href={href} className={className}>
      {content}
    </Link>
  )
}
