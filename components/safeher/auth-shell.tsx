import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { LogoMark } from './logo'
import { isFirebaseConfigured, missingFirebaseEnv } from '@/lib/firebase/config'
import { Notice } from './notice'

export function AuthShell({
  title,
  subtitle,
  backHref = '/welcome',
  children,
  footer,
}: {
  title: string
  subtitle: string
  backHref?: string
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 md:max-w-xl md:px-8 pb-8 pt-[max(env(safe-area-inset-top),1rem)]">
      <Link
        href={backHref}
        className="flex size-11 items-center justify-center rounded-xl bg-secondary hover:bg-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ChevronLeft className="size-5" aria-hidden="true" />
        <span className="sr-only">Back</span>
      </Link>
      <div className="mt-6 flex items-center gap-3">
        <LogoMark size="sm" />
        <div>
          <h1 className="text-2xl font-bold text-balance">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
      </div>
      {isFirebaseConfigured ? null : (
        <Notice variant="backend" title="Firebase not configured" className="mt-5">
          Sign-in is disabled until these environment variables are set: {missingFirebaseEnv.join(', ')}.
        </Notice>
      )}
      <div className="mt-6 flex-1">{children}</div>
      <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>
    </main>
  )
}
