'use client'

import dynamic from 'next/dynamic'
import type { Coords } from '@/lib/geo'
import { cn } from '@/lib/utils'

export type MapPoint = Coords & { id: string; label: string }

export type MapViewProps = {
  center: Coords
  accuracy?: number
  points?: MapPoint[]
  centerLabel?: string
  className?: string
}

const MapViewInner = dynamic(() => import('./map-view-inner'), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-muted" aria-hidden="true" />,
})

export function MapView({ className, ...props }: MapViewProps) {
  return (
    <div
      role="region"
      aria-label={`Map showing ${props.centerLabel ?? 'a location'}`}
      className={cn('relative isolate overflow-hidden rounded-2xl border border-border', className)}
    >
      <MapViewInner {...props} className="size-full" />
    </div>
  )
}
