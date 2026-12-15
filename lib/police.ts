import type { Coords } from './geo'

/**
 * Real police stations from OpenStreetMap (Overpass API), queried directly from the device.
 * Runs client-side so it works in the static Capacitor build, which has no server.
 */

export type Station = { id: string; name: string; phone: string | null; address: string | null; lat: number; lon: number }

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter'

type OverpassElement = {
  id: number
  type: string
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

export async function fetchPoliceStations(center: Coords, radius = 5000): Promise<Station[]> {
  const r = Math.min(Math.max(radius, 500), 15000)
  const query = `[out:json][timeout:20];nwr["amenity"="police"](around:${r},${center.lat},${center.lon});out center 40;`

  let res: Response
  try {
    res = await fetch(OVERPASS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(25000),
    })
  } catch {
    throw new Error('Could not reach the map data service. Check your connection and try again.')
  }
  if (res.status === 429 || res.status === 504) throw new Error('The map data service is busy. Wait a moment and try again.')
  if (!res.ok) throw new Error('The map data service returned an error. Please try again.')

  const data = (await res.json()) as { elements: OverpassElement[] }
  return data.elements
    .map((el): Station | null => {
      const point = el.center ?? (el.lat !== undefined && el.lon !== undefined ? { lat: el.lat, lon: el.lon } : null)
      if (!point) return null
      const t = el.tags ?? {}
      const address = [t['addr:housenumber'], t['addr:street'], t['addr:city']].filter(Boolean).join(', ')
      return {
        id: `${el.type}-${el.id}`,
        name: t.name ?? t['name:en'] ?? 'Police station (unnamed)',
        phone: t.phone ?? t['contact:phone'] ?? null,
        address: address || null,
        lat: point.lat,
        lon: point.lon,
      }
    })
    .filter((s): s is Station => s !== null)
}
