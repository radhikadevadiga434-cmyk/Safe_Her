'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { checkPermission, getPosition, watchPosition, type GeoFix } from '@/lib/platform/geolocation'

export type LocationStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable' | 'error'

export type LocationFix = GeoFix

type LocationState = {
  status: LocationStatus
  fix: LocationFix | null
  error: string | null
  watching: boolean
  requestOnce: () => Promise<LocationFix | null>
  startWatching: () => void
  stopWatching: () => void
}

const LocationContext = createContext<LocationState | null>(null)

/** Real device location only. Nothing here is ever simulated. */
export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<LocationStatus>('idle')
  const [fix, setFix] = useState<LocationFix | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [watching, setWatching] = useState(false)
  const stopRef = useRef<(() => void) | null>(null)
  const requestIdRef = useRef(0)

  useEffect(() => {
    let active = true
    checkPermission()
      .then((perm) => {
        if (!active) return
        if (perm === 'denied') {
          setStatus('denied')
          setError('Location permission is blocked. Allow location for SafeHer in your browser or phone settings, then try again.')
        } else if (perm === 'unsupported') {
          setStatus('unavailable')
          setError('This device or browser does not support location services.')
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const requestOnce = useCallback(async (): Promise<LocationFix | null> => {
    const requestId = ++requestIdRef.current
    setStatus('requesting')
    setError(null)
    try {
      const result = await getPosition()
      if (requestId !== requestIdRef.current) return null
      if ('fix' in result) {
        setFix(result.fix)
        setStatus('granted')
        return result.fix
      }
      setStatus(result.failure.status)
      setError(result.failure.message)
      return null
    } catch {
      if (requestId === requestIdRef.current) {
        setStatus('error')
        setError('Could not get your location. Check that location services are available, then try again.')
      }
      return null
    }
  }, [])

  const stopWatching = useCallback(() => {
    stopRef.current?.()
    stopRef.current = null
    setWatching(false)
  }, [])

  const startWatching = useCallback(() => {
    if (stopRef.current) return
    setStatus((s) => (s === 'granted' ? s : 'requesting'))
    setError(null)
    setWatching(true)
    try {
      stopRef.current = watchPosition(
        (next) => {
          setFix(next)
          setStatus('granted')
          setError(null)
        },
        (failure) => {
          setStatus(failure.status)
          setError(failure.message)
          if (failure.status !== 'error') {
            stopRef.current?.()
            stopRef.current = null
            setWatching(false)
          }
        },
      )
    } catch {
      stopRef.current = null
      setWatching(false)
      setStatus('error')
      setError('Could not start location updates. Check location permissions and try again.')
    }
  }, [])

  useEffect(() => () => stopRef.current?.(), [])

  const value = useMemo(
    () => ({ status, fix, error, watching, requestOnce, startWatching, stopWatching }),
    [status, fix, error, watching, requestOnce, startWatching, stopWatching],
  )

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>
}

export function useLocation(): LocationState {
  const ctx = useContext(LocationContext)
  if (!ctx) throw new Error('useLocation must be used inside LocationProvider')
  return ctx
}
