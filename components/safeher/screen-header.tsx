'use client'

import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'

type ScreenHeaderProps = {
  title: string
  subtitle?: string
  backHref?: string
  action?: React.ReactNode
}

export function ScreenHeader({ title, subtitle, backHref, action }: ScreenHeaderProps) {
  return (
    <header className="sticky top-0 z-20 -mx-5 mb-4 flex items-center gap-3 border-b border-border bg-background/90 px-5 pb-3 pt-[max(env(safe-area-inset-top),0.75rem)] backdrop-blur">
      {backHref ? (
        <Link
          href={backHref}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
          <span className="sr-only">Back</span>
        </Link>
      ) : null}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl font-bold leading-tight text-balance">{title}</h1>
        {subtitle ? <p className="truncate text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  )
}
