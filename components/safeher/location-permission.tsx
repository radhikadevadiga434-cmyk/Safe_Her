'use client'

import { LoaderCircle, LocateFixed, MapPinOff } from 'lucide-react'
import { useLocation } from '@/lib/location-store'
import { actionButton } from './action-button'
import { Notice } from './notice'

/** Shown when no location fix exists yet. Explains why location is needed before the browser prompt. */
export function LocationPermission({ reason, onSuccess }: { reason: string; onSuccess?: () => void }) {
  const { status, error, requestOnce } = useLocation()
  const requesting = status === 'requesting'

  async function requestLocation() {
    const fix = await requestOnce()
    if (fix) onSuccess?.()
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/20 text-ring" aria-hidden="true">
        {status === 'denied' || status === 'unavailable' ? <MapPinOff className="size-8" /> : <LocateFixed className="size-8" />}
      </span>
      <div>
        <h2 className="text-lg font-bold">Allow location access</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{reason}</p>
        <p className="mt-2 text-sm font-semibold" role="status">
          Permission status: {status === 'granted' ? 'Allowed' : status === 'requesting' ? 'Requesting location' : status === 'denied' ? 'Blocked' : status === 'unavailable' ? 'Unavailable' : status === 'error' ? 'Could not locate you' : 'Not checked'}
        </p>
      </div>
      {error ? (
        <Notice variant="warning" title="Location not available" className="text-left" live>
          {error}
        </Notice>
      ) : null}
      {status !== 'unavailable' ? (
        <button type="button" onClick={() => void requestLocation()} disabled={requesting} className={actionButton('primary')}>
          {requesting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <LocateFixed aria-hidden="true" />}
          {requesting ? 'Getting your location…' : status === 'denied' || status === 'error' ? 'Try again' : 'Use my location'}
        </button>
      ) : null}
      <p className="text-xs text-muted-foreground">Your location is only read on this device and is never stored by SafeHer.</p>
    </div>
  )
}
