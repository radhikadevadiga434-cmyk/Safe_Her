'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BookOpen, MapPin, Settings, ShieldCheck, Siren, Users } from 'lucide-react'
import { FeatureTile } from '@/components/safeher/feature-tile'
import { LogoMark } from '@/components/safeher/logo'
import { Notice } from '@/components/safeher/notice'
import { SosHoldButton } from '@/components/safeher/sos-hold-button'
import { StatusPill } from '@/components/safeher/status-pill'
import { useApp } from '@/lib/app-store'
import { useLocation } from '@/lib/location-store'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function HomeScreen() {
  const router = useRouter()
  const { user, contacts, requestSos } = useApp()
  const { status } = useLocation()
  const firstName = user?.name.split(' ')[0] ?? ''

  return (
    <div className="pt-[max(env(safe-area-inset-top),1.25rem)]">
      <header className="flex items-center gap-3">
        <LogoMark size="sm" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted-foreground">{greeting()},</p>
          <h1 className="truncate text-xl font-bold">{firstName}</h1>
        </div>
        <Link
          href="/settings"
          className="flex size-11 items-center justify-center rounded-xl bg-secondary hover:bg-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Settings className="size-5" aria-hidden="true" />
          <span className="sr-only">Settings</span>
        </Link>
      </header>

      <div className="md:mt-6 md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-start md:gap-6">
        <div>
          <section aria-labelledby="sos-heading" className="mt-6 flex flex-col items-center rounded-3xl border border-border bg-gradient-to-b from-card to-background px-4 pb-6 pt-8 md:mt-0">
            <h2 id="sos-heading" className="sr-only">
              Emergency SOS
            </h2>
            <SosHoldButton
              onActivate={() => {
                requestSos()
                router.push('/sos')
              }}
            />
            <p className="mt-4 text-center text-sm text-muted-foreground text-pretty">
              Press and hold for 2 seconds. You will have time to cancel.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <StatusPill tone={contacts.length > 0 ? 'success' : 'warning'}>
                {contacts.length > 0 ? `${contacts.length} trusted contact${contacts.length > 1 ? 's' : ''}` : 'No contacts yet'}
              </StatusPill>
              <StatusPill tone={status === 'granted' ? 'success' : status === 'denied' ? 'danger' : 'neutral'}>
                {status === 'granted' ? 'Location ready' : status === 'denied' ? 'Location blocked' : 'Location not checked'}
              </StatusPill>
            </div>
          </section>

          {contacts.length === 0 ? (
            <Notice variant="warning" title="Add a trusted contact" className="mt-4">
              SOS can only message people you have added.{' '}
              <Link href="/contacts" className="font-semibold text-foreground underline underline-offset-4">
                Add one now
              </Link>
            </Notice>
          ) : null}
        </div>

        <div>
          <h2 className="mt-7 text-base font-bold md:mt-0">Quick access</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 md:gap-4">
            <FeatureTile href="/contacts" title="Emergency Contacts" description="Manage trusted people" icon={Users} tone="purple" />
            <FeatureTile href="/location" title="Your Location" description="View or share a map link" icon={MapPin} tone="blue" />
            <FeatureTile href="/police" title="Nearby Police" description="Stations around you" icon={Siren} tone="red" />
            <FeatureTile href="/tips" title="Safety Tips" description="Guides and helplines" icon={BookOpen} tone="green" />
          </div>

          <Link
            href="/status"
            className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ShieldCheck className="size-6 shrink-0 text-ring" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">What works now</span>
              <span className="block text-sm text-muted-foreground">See which features are ready and which are in progress</span>
            </span>
          </Link>
        </div>
      </div>
    </div>
  )
}
