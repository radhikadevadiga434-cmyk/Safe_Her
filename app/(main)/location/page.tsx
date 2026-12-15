'use client'

import { useEffect, useRef, useState } from 'react'
import { Copy, LocateFixed, MessageSquare, Pause, Play, Radio, Share2, Square } from 'lucide-react'
import { actionButton } from '@/components/safeher/action-button'
import { LocationPermission } from '@/components/safeher/location-permission'
import { MapView } from '@/components/safeher/map-view'
import { Notice } from '@/components/safeher/notice'
import { ScreenHeader } from '@/components/safeher/screen-header'
import { StatusPill } from '@/components/safeher/status-pill'
import { useApp } from '@/lib/app-store'
import { formatCoords, mapsLink, smsLink } from '@/lib/geo'
import { useLocation } from '@/lib/location-store'
import { startLiveShare, stopLiveShare, uploadWebFix } from '@/lib/live-share'
import type { ShareStatus } from '@/lib/live-share'

function locationMessage(fix: { lat: number; lon: number; accuracy: number }) {
  return `My current location (±${Math.round(fix.accuracy)} m): ${mapsLink(fix)}`
}

export default function LocationScreen() {
  const { user, contacts, mode, uid } = useApp()
  const { fix, status, error, watching, requestOnce, startWatching, stopWatching } = useLocation()
  const [copied, setCopied] = useState(false)
  const [shareStatus, setShareStatus] = useState<ShareStatus>('idle')
  const [shareError, setShareError] = useState<string | null>(null)
  const [lastUploadAt, setLastUploadAt] = useState<number | null>(null)
  const webUploadStopRef = useRef<(() => void) | null>(null)
  const webUploadRef = useRef<{ uid: string; last: number } | null>(null)

  const sharingActive = shareStatus === 'sharing' || shareStatus === 'starting'

  function stopWebUpload() {
    webUploadStopRef.current?.()
    webUploadStopRef.current = null
    webUploadRef.current = null
  }

  // Cleans up the web upload watch and native service when leaving the screen.
  useEffect(
    () => () => {
      webUploadStopRef.current?.()
      webUploadStopRef.current = null
    },
    [],
  )

  async function startSharing() {
    if (!uid || mode !== 'firebase') {
      setShareError('Sign in so SafeHer can store your live position for people you trust.')
      return
    }
    setShareError(null)
    setShareStatus('starting')
    const result = await startLiveShare({ uid })
    if (result.status === 'error') {
      setShareStatus('error')
      setShareError(result.error)
      return
    }
    if (result.status === 'idle') {
      // Browser fallback: watch GPS here and upload real fixes while this screen stays open.
      startWatching()
      webUploadRef.current = { uid, last: 0 }
      webUploadStopRef.current = watchAndUpload()
    }
    setShareStatus('sharing')
  }

  function watchAndUpload() {
    // Minimal local loop: reuse the location store's fix via polling upload.
    const interval = setInterval(async () => {
      const state = webUploadRef.current
      if (!state) return
      const latest = await requestOnce()
      if (!latest) return
      try {
        await uploadWebFix(state.uid, latest)
        setLastUploadAt(Date.now())
      } catch {
        // Upload errors surface via Firestore rules; keep the local watch running.
      }
    }, 30_000)
    return () => clearInterval(interval)
  }

  async function stopSharing() {
    if (!uid) return
    stopWebUpload()
    await stopLiveShare(uid)
    setShareStatus('idle')
    setLastUploadAt(null)
  }

  if (!fix) {
    return (
      <div>
        <ScreenHeader title="Your location" backHref="/home" />
        <LocationPermission reason="SafeHer needs your location to show you on the map and include a link in messages you choose to send." />
      </div>
    )
  }

  const updated = new Date(fix.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  async function textLocation() {
    const latest = await requestOnce()
    if (!latest) return
    window.location.href = smsLink(contacts.map((contact) => contact.phone), locationMessage(latest))
  }

  async function share() {
    const latest = await requestOnce()
    if (!latest) return
    const link = mapsLink(latest)
    const text = locationMessage(latest)
    if (navigator.share) {
      try {
        await navigator.share({ title: 'My location', text, url: link })
        return
      } catch {
        // Share dismissed; fall back to clipboard.
      }
    }
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <div>
      <ScreenHeader
        title="Your location"
        subtitle={`Latest successful reading at ${updated}`}
        backHref="/home"
        action={<StatusPill tone={watching ? 'success' : 'neutral'}>{watching ? 'Live' : 'Paused'}</StatusPill>}
      />

      <MapView center={fix} accuracy={fix.accuracy} centerLabel="Latest successful reading" className="h-72" />

      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-border bg-card p-4 text-sm">
        <div>
          <dt className="text-muted-foreground">Coordinates</dt>
          <dd className="font-semibold tabular-nums">{formatCoords(fix)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Accuracy</dt>
          <dd className="font-semibold">±{Math.round(fix.accuracy)} m</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Permission status</dt>
          <dd className="font-semibold">{status === 'granted' ? 'Allowed' : status === 'requesting' ? 'Requesting' : status === 'denied' ? 'Blocked' : 'Needs refresh'}</dd>
        </div>
      </dl>
      {status !== 'granted' && status !== 'requesting' ? (
        <p className="mt-3 text-sm text-muted-foreground">This is the last successful reading, not a confirmed current position. Refresh before sharing or using it for directions.</p>
      ) : null}

      {error ? (
        <Notice variant="warning" title="Location issue" className="mt-4" live>
          {error}
        </Notice>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={watching ? stopWatching : startWatching} className={actionButton(watching ? 'secondary' : 'primary')}>
          {watching ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {watching ? 'Pause' : 'Follow me'}
        </button>
        <button type="button" onClick={() => void requestOnce()} disabled={status === 'requesting'} aria-busy={status === 'requesting'} className={actionButton('secondary')}>
          <LocateFixed aria-hidden="true" />
          {status === 'requesting' ? 'Locating…' : 'Refresh My Location'}
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-3">
        {sharingActive ? (
          <button type="button" onClick={() => void stopSharing()} className={actionButton('secondary')}>
            <Square aria-hidden="true" />
            Stop sharing my live location
          </button>
        ) : (
          <button type="button" onClick={() => void startSharing()} className={actionButton('primary')}>
            <Radio aria-hidden="true" />
            Share live location
          </button>
        )}
        {shareStatus === 'sharing' && lastUploadAt ? (
          <p className="text-center text-xs text-muted-foreground">Last position update sent at {new Date(lastUploadAt).toLocaleTimeString()}</p>
        ) : null}
        {shareError ? (
          <Notice variant="warning" title="Live sharing problem" live>
            {shareError}
          </Notice>
        ) : null}
        <button type="button" onClick={() => void share()} disabled={status === 'requesting'} className={actionButton('outline')}>
          {copied ? <Copy aria-hidden="true" /> : <Share2 aria-hidden="true" />}
          {copied ? 'Link copied' : 'Share my location'}
        </button>
        {contacts.length > 0 ? (
          <button type="button" onClick={() => void textLocation()} disabled={status === 'requesting'} className={actionButton('outline')}>
            <MessageSquare aria-hidden="true" />
            {status === 'requesting' ? 'Getting your location…' : 'Text location to contacts'}
          </button>
        ) : null}
      </div>

      <p className="sr-only" role="status">
        {copied ? 'Location link copied to clipboard.' : ''}
      </p>

      <Notice variant="info" title={sharingActive ? 'Live location sharing is on' : 'On-screen updates only'} className="mt-4">
        {sharingActive
          ? 'Your real position is stored securely in your SafeHer account while sharing is on. In the Android app this continues in the background under a persistent notification. On the web it works only while this screen stays open.'
          : '"Follow me" refreshes your position only while this screen is open. Live sharing streams your position only while you have it switched on above.'}
      </Notice>
    </div>
  )
}
