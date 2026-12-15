'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { LogoMark, Wordmark } from '@/components/safeher/logo'
import { useApp } from '@/lib/app-store'

export default function SplashScreen() {
  const router = useRouter()
  const { authStatus } = useApp()

  useEffect(() => {
    if (authStatus === 'loading') return
    const timer = setTimeout(() => router.replace(authStatus === 'signed-in' ? '/home' : '/welcome'), 1200)
    return () => clearTimeout(timer)
  }, [router, authStatus])

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-background via-[oklch(0.22_0.1_290)] to-background px-6">
      <div className="flex flex-col items-center gap-5 animate-in fade-in zoom-in-95 duration-700">
        <LogoMark size="lg" />
        <h1 className="text-4xl">
          <Wordmark />
        </h1>
        <p className="text-base text-muted-foreground">Your Safety, Our Priority.</p>
      </div>
      <div className="absolute bottom-16 flex flex-col items-center gap-3" role="status">
        <div className="flex gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="size-2.5 animate-bounce rounded-full bg-ring motion-reduce:animate-none"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
        <span className="text-xs text-muted-foreground">Loading SafeHer…</span>
      </div>
    </main>
  )
}
