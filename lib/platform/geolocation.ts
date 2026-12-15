import { Capacitor } from '@capacitor/core'

/**
 * One location API for both targets:
 * - Browser / v0 preview: navigator.geolocation
 * - Android (Capacitor): @capacitor/geolocation, which uses ACCESS_FINE_LOCATION / ACCESS_COARSE_LOCATION
 */

export type GeoFix = { lat: number; lon: number; accuracy: number; timestamp: number }
export type GeoPermission = 'granted' | 'denied' | 'prompt' | 'unsupported'
export type GeoFailure = { status: 'denied' | 'error' | 'unavailable'; message: string }

const OPTIONS = { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }

const isNative = () => Capacitor.isNativePlatform()
const webSupported = () => typeof navigator !== 'undefined' && 'geolocation' in navigator

const DENIED: GeoFailure = {
  status: 'denied',
  message: 'Location permission is blocked. Allow location for SafeHer in your browser or phone settings, then try again.',
}

function fromWebError(err: GeolocationPositionError): GeoFailure {
  if (err.code === err.PERMISSION_DENIED) return DENIED
  if (err.code === err.POSITION_UNAVAILABLE)
    return { status: 'error', message: 'Your position is unavailable. Turn on device location (GPS) or move to an open area.' }
  return { status: 'error', message: 'Getting your location took too long. Please try again.' }
}

function fromNativeError(err: unknown): GeoFailure {
  const message = err instanceof Error ? err.message : String(err)
  if (/denied|permission/i.test(message)) return DENIED
  if (/disabled|services/i.test(message)) return { status: 'error', message: 'Location services are off. Turn on location in your phone settings.' }
  return { status: 'error', message: 'Could not get your location. Please try again.' }
}

const UNSUPPORTED: GeoFailure = { status: 'unavailable', message: 'This device or browser does not support location services.' }

export async function checkPermission(): Promise<GeoPermission> {
  if (isNative()) {
    const { Geolocation } = await import('@capacitor/geolocation')
    const { location } = await Geolocation.checkPermissions()
    return location === 'granted' ? 'granted' : location === 'denied' ? 'denied' : 'prompt'
  }
  if (!webSupported()) return 'unsupported'
  try {
    const result = await navigator.permissions.query({ name: 'geolocation' })
    return result.state
  } catch {
    return 'prompt'
  }
}

export async function getPosition(): Promise<{ fix: GeoFix } | { failure: GeoFailure }> {
  if (isNative()) {
    try {
      const { Geolocation } = await import('@capacitor/geolocation')
      const perm = await Geolocation.requestPermissions({ permissions: ['location'] })
      if (perm.location === 'denied') return { failure: DENIED }
      const pos = await Geolocation.getCurrentPosition(OPTIONS)
      return { fix: { lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy, timestamp: pos.timestamp } }
    } catch (err) {
      return { failure: fromNativeError(err) }
    }
  }
  if (!webSupported()) return { failure: UNSUPPORTED }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({ fix: { lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy, timestamp: pos.timestamp } }),
      (err) => resolve({ failure: fromWebError(err) }),
      OPTIONS,
    )
  })
}

/** Starts continuous updates. Returns a function that stops them. */
export function watchPosition(onFix: (fix: GeoFix) => void, onFailure: (f: GeoFailure) => void): () => void {
  if (isNative()) {
    let stopped = false
    let callbackId: string | null = null
    void (async () => {
      try {
        const { Geolocation } = await import('@capacitor/geolocation')
        const perm = await Geolocation.requestPermissions({ permissions: ['location'] })
        if (perm.location === 'denied') return onFailure(DENIED)
        if (stopped) return
        callbackId = await Geolocation.watchPosition(OPTIONS, (pos, err) => {
          if (err) return onFailure(fromNativeError(err))
          if (pos) onFix({ lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy, timestamp: pos.timestamp })
        })
        if (stopped) await Geolocation.clearWatch({ id: callbackId })
      } catch (err) {
        onFailure(fromNativeError(err))
      }
    })()
    return () => {
      stopped = true
      if (callbackId) void import('@capacitor/geolocation').then(({ Geolocation }) => Geolocation.clearWatch({ id: callbackId! }))
    }
  }
  if (!webSupported()) {
    queueMicrotask(() => onFailure(UNSUPPORTED))
    return () => {}
  }
  const id = navigator.geolocation.watchPosition(
    (pos) => onFix({ lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy, timestamp: pos.timestamp }),
    (err) => onFailure(fromWebError(err)),
    OPTIONS,
  )
  return () => navigator.geolocation.clearWatch(id)
}
