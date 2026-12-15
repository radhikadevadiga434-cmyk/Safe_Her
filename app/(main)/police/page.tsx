'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { Navigation, Phone, RefreshCw } from 'lucide-react'
import { actionButton } from '@/components/safeher/action-button'
import { LocationPermission } from '@/components/safeher/location-permission'
import { MapView } from '@/components/safeher/map-view'
import { Notice } from '@/components/safeher/notice'
import { ScreenHeader } from '@/components/safeher/screen-header'
import { directionsLink, distanceInMeters, formatDistance, telLink } from '@/lib/geo'
import { useLocation } from '@/lib/location-store'

type Station = { id: string; name: string; phone: string | null; address: string | null; lat: number; lon: number }

async function fetcher(url: string) {
  const res = await fetch(url)
  const body = await res.json()
  if (!res.ok) throw new Error(body.error ?? 'Request failed')
  return body as { stations: Station[]; radius: number }
}

export default function PoliceScreen() {
  const { fix, requestOnce } = useLocation()
  const [locationReady, setLocationReady] = useState(false)

  useEffect(() => {
    let active = true
    void requestOnce().then((latest) => {
      if (active) setLocationReady(Boolean(latest))
    })
    return () => {
      active = false
    }
  }, [requestOnce])

  const key = locationReady && fix ? `/api/police?lat=${fix.lat.toFixed(6)}&lon=${fix.lon.toFixed(6)}&radius=5000` : null
  const { data, error, isLoading, mutate, isValidating } = useSWR(key, fetcher, { revalidateOnFocus: false })

  async function refreshLocation() {
    setLocationReady(false)
    const latest = await requestOnce()
    setLocationReady(Boolean(latest))
  }

  if (!locationReady || !fix) {
    return (
      <div>
        <ScreenHeader title="Nearby police" backHref="/home" />
        <LocationPermission reason="Your real location is needed to search for police stations around you." onSuccess={() => setLocationReady(true)} />
      </div>
    )
  }

  const stations = (data?.stations ?? [])
    .map((s) => ({ ...s, distance: distanceInMeters(fix, s) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 15)

  return (
    <div>
      <ScreenHeader
        title="Nearby police"
        subtitle="Within 5 km of your latest location"
        backHref="/home"
        action={
          <button
            type="button"
            onClick={() => void refreshLocation()}
            disabled={isValidating}
            aria-label="Refresh my location and nearby stations"
            className="flex size-11 items-center justify-center rounded-xl bg-secondary hover:bg-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <RefreshCw className={`size-5 ${isValidating ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="sr-only">Refresh results</span>
          </button>
        }
      />

      <MapView center={fix} accuracy={fix.accuracy} centerLabel="Your latest location" points={stations.map((s) => ({ id: s.id, lat: s.lat, lon: s.lon, label: s.name }))} className="h-60" />

      <a href={telLink('112')} className={actionButton('sos', { className: 'mt-4' })}>
        <Phone aria-hidden="true" /> In danger? Call 112
      </a>

      <div className="mt-4" aria-live="polite" aria-busy={isLoading}>
        {isLoading ? (
          <ul className="flex flex-col gap-3" aria-label="Loading stations">
            {[0, 1, 2].map((i) => (
              <li key={i} className="h-24 animate-pulse rounded-2xl bg-card" />
            ))}
          </ul>
        ) : error ? (
          <Notice variant="warning" title="Could not load stations">
            {error.message}{' '}
            <button type="button" onClick={() => void mutate()} className="font-semibold text-foreground underline underline-offset-4">
              Try again
            </button>
          </Notice>
        ) : stations.length === 0 ? (
          <Notice variant="info" title="No stations found nearby">
            OpenStreetMap has no police stations listed within 5 km. Call 112 in an emergency.
          </Notice>
        ) : (
          <ul className="flex flex-col gap-3">
            {stations.map((s) => (
              <li key={s.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{s.name}</p>
                    {s.address ? <p className="text-sm text-muted-foreground">{s.address}</p> : null}
                  </div>
                  <span className="shrink-0 rounded-full bg-primary/20 px-2.5 py-1 text-xs font-bold text-ring">{formatDistance(s.distance)}</span>
                </div>
                <div className="mt-3 flex gap-2">
                  <a href={directionsLink(s, fix)} target="_blank" rel="noopener noreferrer" className={actionButton('primary', { size: 'sm' })}>
                    <Navigation className="size-4" aria-hidden="true" /> Directions
                  </a>
                  {s.phone ? (
                    <a href={telLink(s.phone)} className={actionButton('secondary', { size: 'sm' })}>
                      <Phone className="size-4" aria-hidden="true" /> Call
                    </a>
                  ) : (
                    <p className="self-center text-sm text-muted-foreground">Phone not listed. In an emergency, call 112.</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        Station data from OpenStreetMap contributors and may be incomplete. Phone numbers are shown only when listed. To find
        stations, your latest coordinates are sent through SafeHer&apos;s server to the OpenStreetMap Overpass service. SafeHer does not save your location.
      </p>
    </div>
  )
}
