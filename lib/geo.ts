export type Coords = { lat: number; lon: number }

export function distanceInMeters(a: Coords, b: Coords): number {
  const R = 6371000
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(meters < 10000 ? 1 : 0)} km`
}

export function mapsLink({ lat, lon }: Coords): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lon.toFixed(6)}`
}

export function directionsLink(destination: Coords, origin?: Coords | null): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${destination.lat},${destination.lon}`,
    travelmode: 'driving',
  })
  if (origin) params.set('origin', `${origin.lat},${origin.lon}`)
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

export function telLink(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

/** Android-style sms: URI with multiple recipients. The user still has to press Send. */
export function smsLink(phones: string[], body: string): string {
  const recipients = phones.map((p) => p.replace(/[^\d+]/g, '')).join(',')
  return `sms:${recipients}?body=${encodeURIComponent(body)}`
}

export function formatCoords({ lat, lon }: Coords): string {
  return `Lat ${lat.toFixed(5)}, Lon ${lon.toFixed(5)}`
}
