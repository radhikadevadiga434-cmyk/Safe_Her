'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { isNavItemActive, NAV_ITEMS } from '@/components/safeher/nav-items'
import { LogoMark } from '@/components/safeher/logo'
import { cn } from '@/lib/utils'

export function SideNav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Main"
      className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col border-r border-border bg-card px-2 py-6 md:flex lg:w-60 lg:px-4"
    >
      <Link
        href="/home"
        aria-label="SafeHer home"
        className="mb-6 flex items-center justify-center gap-3 rounded-xl px-2 py-2 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:justify-start"
      >
        <LogoMark size="sm" />
        <span className="hidden text-lg font-bold lg:inline">SafeHer</span>
      </Link>

      <ul className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => {
          const active = isNavItemActive(pathname, item.href)
          const Icon = item.icon
          const emphasis = 'emphasis' in item
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 lg:flex-row lg:gap-3 lg:px-3 lg:text-sm',
                  emphasis
                    ? 'bg-sos font-bold text-sos-foreground hover:bg-sos/90 focus-visible:ring-sos/60'
                    : cn(
                        'focus-visible:ring-ring/50',
                        active ? 'bg-primary/25 text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      ),
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
