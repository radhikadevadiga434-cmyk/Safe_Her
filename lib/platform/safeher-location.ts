import { registerPlugin } from '@capacitor/core'
import type { PluginListenerHandle } from '@capacitor/core'

export const LIVE_SHARE_INTERVAL_SECONDS = { min: 15, default: 30, max: 300 } as const

export type LiveShareStatus = 'starting' | 'sharing' | 'paused' | 'stopped' | 'interrupted' | 'error'

export type PermissionValue = 'granted' | 'denied'

export type LiveSharePermissions = {
  location: PermissionValue
  notifications: PermissionValue
}

export type LiveShareState = {
  status: LiveShareStatus
  errorCode?: string
  lastUploadAt?: number
}

/**
 * Pass the Firebase ID token from `auth.currentUser.getIdToken()` once, when the user taps Start.
 * Native code exchanges it for its own Firebase session and does not need it again.
 * Never pass a refresh token; the bridge has no field for one.
 */
export type StartLiveShareOptions = {
  uid: string
  projectId: string
  apiKey: string
  appId: string
  apiBaseUrl: string
  idToken: string
  updateIntervalSeconds?: number
}

export type SafeHerLocationPlugin = {
  checkPermissions(): Promise<LiveSharePermissions>
  requestPermissions(): Promise<LiveSharePermissions>
  startSharing(options: StartLiveShareOptions): Promise<LiveShareState>
  pauseSharing(): Promise<LiveShareState>
  resumeSharing(): Promise<LiveShareState>
  stopSharing(): Promise<LiveShareState>
  getStatus(): Promise<LiveShareState>
  addListener(
    eventName: 'sharingStatusChanged',
    listener: (state: LiveShareState) => void,
  ): Promise<PluginListenerHandle>
}

export const SafeHerLocation = registerPlugin<SafeHerLocationPlugin>('SafeHerLocation')
