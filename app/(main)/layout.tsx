'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { BottomNav } from '@/components/safeher/bottom-nav'
import { SideNav } from '@/components/safeher/side-nav'
import { useApp } from '@/lib/app-store'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, authStatus } = useApp()
  const router = useRouter()

  useEffect(() => {
    if (authStatus === 'signed-out') router.replace('/login')
  }, [authStatus, router])

  if (authStatus !== 'signed-in' || !user) {
    return (
      <main className="flex min-h-dvh items-center justify-center" role="status">
        <span className="text-sm text-muted-foreground">Loading SafeHer…</span>
      </main>
    )
  }

  return (
    <div className="md:flex md:min-h-dvh">
      <SideNav />
      <main className="mx-auto min-h-dvh w-full max-w-md px-5 pb-32 sm:max-w-xl md:max-w-none md:flex-1 md:px-8 md:pb-12 lg:px-12">
        <div className="md:mx-auto md:max-w-3xl lg:max-w-5xl">{children}</div>
      </main>
      <BottomNav />
    </div>
  )
}
