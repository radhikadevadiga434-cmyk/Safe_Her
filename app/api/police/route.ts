import { NextResponse, type NextRequest } from 'next/server'

export const maxDuration = 30

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.vk.com/osm/tools/overpass/api/interpreter',
]
const REQUEST_TIMEOUT_MS = 20_000
const TOTAL_REQUEST_TIMEOUT_MS = 30_000
const MAX_ATTEMPTS_PER_ENDPOINT = 2

const delay = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

function distanceInMeters(from: { lat: number; lon: number }, to: { lat: number; lon: number }) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180
  const latDelta = radians(to.lat - from.lat)
  const lonDelta = radians(to.lon - from.lon)
  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(radians(from.lat)) * Math.cos(radians(to.lat)) * Math.sin(lonDelta / 2) ** 2
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

type OverpassElement = {
  id: number
  type: string
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

export async function GET(request: NextRequest) {
  const latParam = request.nextUrl.searchParams.get('lat')
  const lonParam = request.nextUrl.searchParams.get('lon')
  const lat = latParam === null || latParam.trim() === '' ? Number.NaN : Number(latParam)
  const lon = lonParam === null || lonParam.trim() === '' ? Number.NaN : Number(lonParam)
  const radius = 5000

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: 'Valid lat and lon are required.' }, { status: 400 })
  }

  const query = `[out:json][timeout:18];nwr["amenity"="police"](around:${radius},${lat},${lon});out center;`
  let data: { elements: OverpassElement[] } | null = null
  const requestDeadline = Date.now() + TOTAL_REQUEST_TIMEOUT_MS

  for (const endpoint of OVERPASS_ENDPOINTS) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_ENDPOINT; attempt += 1) {
      const remainingMs = requestDeadline - Date.now()
      if (remainingMs <= 0) break

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'SafeHer/1.0' },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(Math.min(REQUEST_TIMEOUT_MS, remainingMs)),
        })
        if (!res.ok) {
          if (res.status === 429 || res.status >= 500) throw new Error(`Overpass responded ${res.status}`)
          break
        }
        const response = (await res.json()) as { elements?: OverpassElement[] }
        if (!Array.isArray(response.elements)) throw new Error('Overpass returned an invalid response')
        data = { elements: response.elements }
        break
      } catch {
        if (attempt + 1 < MAX_ATTEMPTS_PER_ENDPOINT) await delay(250 * 2 ** attempt)
      }
    }
    if (data) break
  }

  if (!data) {
    return NextResponse.json(
      { error: 'Nearby police station data is temporarily unavailable. Please try again shortly or call 112 in an emergency.' },
      { status: 502 },
    )
  }

  const stations = data.elements
    .map((el) => {
      const point = el.center ?? (el.lat !== undefined && el.lon !== undefined ? { lat: el.lat, lon: el.lon } : null)
      if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lon)) return null
      const t = el.tags ?? {}
      const address = [t['addr:housenumber'], t['addr:street'], t['addr:city']].filter(Boolean).join(', ')
      return {
        id: `${el.type}-${el.id}`,
        name: t.name ?? t['name:en'] ?? 'Police station (unnamed)',
        phone: t.phone ?? t['contact:phone'] ?? null,
        address: address || null,
        lat: point.lat,
        lon: point.lon,
        distance: distanceInMeters({ lat, lon }, point),
      }
    })
    .filter((station): station is NonNullable<typeof station> => station !== null)
    .sort((a, b) => a.distance - b.distance)

  return NextResponse.json({ stations, radius }, { headers: { 'Cache-Control': 'private, no-store' } })
}
