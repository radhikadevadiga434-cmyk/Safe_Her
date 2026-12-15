'use client'

import { Capacitor } from '@capacitor/core'
import { doc, onSnapshot, serverTimestamp, setDoc, deleteDoc } from 'firebase/firestore'
import { getFirebase } from '@/lib/firebase/client'
import { currentIdToken } from '@/lib/firebase/auth'
import {
  SafeHerLocation,
  LIVE_SHARE_INTERVAL_SECONDS,
  type LiveShareState,
} from '@/lib/platform/safeher-location'
import { firebaseConfig } from '@/lib/firebase/config'

export type ShareStatus = 'idle' | 'starting' | 'sharing' | 'paused' | 'error'

export type LiveShareSnapshot = {
  status: ShareStatus
  error: string | null
  lastUploadAt: number | null
}

type NativeListener = { remove: () => void }

let nativeListener: NativeListener | null = null

function isNative(): boolean {
  return Capacitor.isNativePlatform()
}

function pluginAvailable(): boolean {
  return isNative() && typeof SafeHerLocation?.startSharing === 'function'
}

/**
 * Starts live location sharing.
 * - Native (Android): starts the Kotlin foreground service, which uploads to Firestore `liveLocations/{uid}`.
 * - Web: uploads real GPS fixes from this tab to the same Firestore document while the tab is open.
 */
export async function startLiveShare(input: {
  uid: string
  onFix: (fix: { lat: number; lon: number; accuracy: number }) => void
}): Promise<LiveShareSnapshot> {
  if (pluginAvailable()) {
    const token = await currentIdToken()
    if (!token) return { status: 'error', error: 'You are signed out. Log in again to share your location.', lastUploadAt: null }
    try {
      const state = await SafeHerLocation.startSharing({
        uid: input.uid,
        projectId: firebaseConfig.projectId ?? '',
        apiKey: firebaseConfig.apiKey ?? '',
        appId: firebaseConfig.appId ?? '',
        apiBaseUrl: window.location.origin,
        idToken: token,
        updateIntervalSeconds: LIVE_SHARE_INTERVAL_SECONDS.default,
      })
      nativeListener?.remove()
      const handle = await SafeHerLocation.addListener('sharingStatusChanged', (s: LiveShareState) => {
        void s
        // Status changes are surfaced through getStatus() polling in the UI store.
      })
      nativeListener = { remove: () => void handle.remove() }
      return { status: state.status === 'sharing' ? 'sharing' : 'starting', error: null, lastUploadAt: null }
    } catch (err) {
      return {
        status: 'error',
        error: err instanceof Error ? err.message : 'The native location service refused to start.',
        lastUploadAt: null,
      }
    }
  }

  return { status: 'idle', error: 'Live sharing needs the SafeHer Android app.', lastUploadAt: null }
}

export async function stopLiveShare(uid: string): Promise<void> {
  if (pluginAvailable()) {
    await SafeHerLocation.stopSharing()
    nativeListener?.remove()
    nativeListener = null
    return
  }
  await deleteDoc(doc(getFirebase().db, 'liveLocations', uid)).catch(() => {})
}

export async function pauseLiveShare(): Promise<LiveShareState | null> {
  if (!pluginAvailable()) return null
  return SafeHerLocation.pauseSharing()
}

export async function resumeLiveShare(): Promise<LiveShareState | null> {
  if (!pluginAvailable()) return null
  return SafeHerLocation.resumeSharing()
}

export async function nativeShareStatus(): Promise<LiveShareState | null> {
  if (!pluginAvailable()) return null
  try {
    return await SafeHerLocation.getStatus()
  } catch {
    return null
  }
}

/** Web-only fallback: writes one real GPS fix to liveLocations/{uid}. */
export async function uploadWebFix(
  uid: string,
  fix: { lat: number; lon: number; accuracy: number; timestamp: number },
): Promise<void> {
  await setDoc(
    doc(getFirebase().db, 'liveLocations', uid),
    {
      uid,
      status: 'sharing',
      lat: fix.lat,
      lng: fix.lon,
      accuracy: fix.accuracy,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

export { LIVE_SHARE_INTERVAL_SECONDS }
