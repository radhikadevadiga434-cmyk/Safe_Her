'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Copy, LoaderCircle, MapPin, MessageSquare, Phone, Share2, ShieldCheck } from 'lucide-react'
import { actionButton } from '@/components/safeher/action-button'
import { ConfirmDialog } from '@/components/safeher/confirm-dialog'
import { Notice } from '@/components/safeher/notice'
import { ScreenHeader } from '@/components/safeher/screen-header'
import { SosHoldButton } from '@/components/safeher/sos-hold-button'
import { useApp } from '@/lib/app-store'
import { formatCoords, mapsLink, smsLink, telLink } from '@/lib/geo'
import { useLocation, type LocationFix } from '@/lib/location-store'

const EMERGENCY_NUMBER = '112'

function buildMessage(name: string, fix: LocationFix | null, includeLocation: boolean) {
  const base = `EMERGENCY: ${name} needs help and triggered SafeHer SOS.`
  if (!includeLocation) return `${base} Please call immediately.`
  if (!fix) return `${base} Location could not be determined. Please call immediately.`
  return `${base} Current location (±${Math.round(fix.accuracy)} m): ${mapsLink(fix)} Please call immediately.`
}

export default function SosScreen() {
  const { user, contacts, settings, sosStage, requestSos, cancelSos, activateSos, endSos } = useApp()
  const { error, requestOnce } = useLocation()
  const [sosFix, setSosFix] = useState<LocationFix | null>(null)
  const [sosLocationStatus, setSosLocationStatus] = useState<'idle' | 'requesting' | 'success' | 'error' | 'disabled'>('idle')
  const [secondsLeft, setSecondsLeft] = useState<number>(settings.sosCountdownSeconds)
  const [copied, setCopied] = useState(false)
  const [pendingCall, setPendingCall] = useState<{ label: string; phone: string } | null>(null)

  useEffect(() => {
    if (sosStage !== 'confirming') return
    let remaining = settings.sosCountdownSeconds
    setSecondsLeft(remaining)
    const interval = setInterval(() => {
      remaining -= 1
      setSecondsLeft(remaining)
      if (remaining <= 0) {
        clearInterval(interval)
        activateSos()
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [sosStage, settings.sosCountdownSeconds, activateSos])

  const refreshSosLocation = useCallback(async () => {
    setSosFix(null)
    setSosLocationStatus('requesting')
    const latest = await requestOnce()
    setSosFix(latest)
    setSosLocationStatus(latest ? 'success' : 'error')
  }, [requestOnce])

  useEffect(() => {
    if (sosStage !== 'active') {
      setSosFix(null)
      setSosLocationStatus('idle')
      return
    }
    if (!settings.includeLocationInSos) {
      setSosFix(null)
      setSosLocationStatus('disabled')
      return
    }
    void refreshSosLocation()
  }, [sosStage, settings.includeLocationInSos, refreshSosLocation])

  const message = buildMessage(user?.name ?? 'A SafeHer user', sosFix, settings.includeLocationInSos)
  const locating =
    settings.includeLocationInSos &&
    (sosLocationStatus === 'idle' || sosLocationStatus === 'disabled' || sosLocationStatus === 'requesting')

  function call(label: string, phone: string) {
    if (settings.confirmBeforeCalling) setPendingCall({ label, phone })
    else window.location.href = telLink(phone)
  }

  async function shareMessage() {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'SafeHer SOS', text: message })
        return
      } catch {
        // User dismissed the share sheet; fall through to copy.
      }
    }
    await navigator.clipboard.writeText(message)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  if (sosStage === 'confirming') {
    return (
      <div className="flex min-h-[calc(100dvh-8rem)] flex-col items-center justify-center text-center" role="alertdialog" aria-labelledby="countdown-title" aria-describedby="countdown-desc">
        <p id="countdown-title" className="text-sm font-bold uppercase tracking-widest text-sos">
          Starting SOS
        </p>
        <p className="mt-4 text-8xl font-black tabular-nums" aria-live="assertive" aria-atomic="true">
          {secondsLeft}
        </p>
        <p id="countdown-desc" className="mt-4 max-w-xs text-muted-foreground text-pretty">
          Emergency actions will open when the countdown ends. Pressed by mistake? Cancel now.
        </p>
        <button type="button" onClick={cancelSos} className={actionButton('secondary', { className: 'mt-8 h-14 text-lg' })} autoFocus>
          Cancel SOS
        </button>
        <button type="button" onClick={activateSos} className={actionButton('sos', { className: 'mt-3' })}>
          Start now
        </button>
      </div>
    )
  }

  if (sosStage === 'active') {
    return (
      <div>
        <ScreenHeader title="SOS active" subtitle="Use the actions below to get help" />
        <Notice variant="info" title="Nothing has been sent automatically">
          Messages open in your SMS app and calls open in your dialer. You must press Send or Call yourself. This web version cannot send messages or make calls for you.
        </Notice>

        <button type="button" onClick={() => call('Emergency services', EMERGENCY_NUMBER)} className={actionButton('sos', { className: 'mt-4 h-16 text-lg' })}>
          <Phone aria-hidden="true" />
          Call emergency services ({EMERGENCY_NUMBER})
        </button>

        <section aria-labelledby="loc-heading" className="mt-4 rounded-2xl border border-border bg-card p-4">
          <h2 id="loc-heading" className="flex items-center gap-2 font-bold">
            <MapPin className="size-5 text-ring" aria-hidden="true" /> Location in message
          </h2>
          <div className="mt-2 text-sm text-muted-foreground" aria-live="polite">
            {!settings.includeLocationInSos ? (
              <p>
                Location sharing in SOS is off.{' '}
                <Link href="/settings" className="font-semibold text-foreground underline underline-offset-4">
                  Change in settings
                </Link>
              </p>
            ) : locating ? (
              <p className="flex items-center gap-2">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> Getting your real GPS location…
              </p>
            ) : sosFix ? (
              <p>
                {formatCoords(sosFix)} (accuracy ±{Math.round(sosFix.accuracy)} m)
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <p>{error ?? 'The latest location request failed.'} The message will say your location is unknown.</p>
                <button type="button" onClick={() => void refreshSosLocation()} disabled={locating} className={actionButton('secondary', { size: 'sm', full: false, className: 'self-start' })}>
                  Try location again
                </button>
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="contacts-heading" className="mt-4 rounded-2xl border border-border bg-card p-4">
          <h2 id="contacts-heading" className="font-bold">
            Alert trusted contacts
          </h2>
          {contacts.length === 0 ? (
            <div className="mt-2 flex flex-col gap-3 text-sm text-muted-foreground">
              <p>You have no emergency contacts, so there is nobody to message.</p>
              <Link href="/contacts" className={actionButton('secondary', { size: 'sm' })}>
                Add a contact
              </Link>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={locating}
                onClick={() => {
                  window.location.href = smsLink(contacts.map((c) => c.phone), message)
                }}
                className={actionButton('primary', { className: 'mt-3 disabled:pointer-events-none disabled:opacity-60' })}
              >
                <MessageSquare aria-hidden="true" />
                Open SMS to {contacts.length} contact{contacts.length > 1 ? 's' : ''}
              </button>
              <ul className="mt-3 flex flex-col gap-2">
                {contacts.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => call(c.name, c.phone)} className={actionButton('secondary', { size: 'sm', className: 'justify-start' })}>
                      <Phone className="size-4" aria-hidden="true" />
                      Call {c.name}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section aria-labelledby="msg-heading" className="mt-4 rounded-2xl border border-border bg-card p-4">
          <h2 id="msg-heading" className="font-bold">
            Message preview
          </h2>
          <p className="mt-2 break-words rounded-xl bg-secondary/60 p-3 text-sm leading-relaxed">{message}</p>
          <button type="button" onClick={shareMessage} className={actionButton('outline', { size: 'sm', className: 'mt-3' })}>
            {copied ? <Copy className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
            {copied ? 'Copied to clipboard' : 'Share or copy message'}
          </button>
        </section>

        <button type="button" onClick={endSos} className={actionButton('secondary', { className: 'mt-6' })}>
          <ShieldCheck aria-hidden="true" />
          {"I'm safe — end SOS"}
        </button>

        <ConfirmDialog
          open={pendingCall !== null}
          title={`Call ${pendingCall?.label ?? ''}?`}
          description={`Your phone dialer will open with ${pendingCall?.phone ?? ''}.`}
          confirmLabel="Open dialer"
          destructive
          onCancel={() => setPendingCall(null)}
          onConfirm={() => {
            if (pendingCall) window.location.href = telLink(pendingCall.phone)
            setPendingCall(null)
          }}
        />
      </div>
    )
  }

  return (
    <div>
      <ScreenHeader title="Emergency SOS" subtitle="Hold the button to start" backHref="/home" />
      <div className="flex flex-col items-center py-6">
        <SosHoldButton onActivate={requestSos} />
        <p className="mt-6 max-w-xs text-center text-sm text-muted-foreground text-pretty">
          After a {settings.sosCountdownSeconds}-second countdown you can call {EMERGENCY_NUMBER}, message your trusted
          contacts with your location, or share an alert.
        </p>
      </div>
      <ol className="mt-2 flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-sm">
        {[
          'Hold SOS for 2 seconds.',
          `Cancel within ${settings.sosCountdownSeconds} seconds if it was a mistake.`,
          'Your real location is read (if allowed).',
          'Tap to open SMS or the dialer, then press Send or Call.',
        ].map((step, i) => (
          <li key={step} className="flex items-start gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/25 text-xs font-bold text-ring">{i + 1}</span>
            <span className="pt-0.5 text-muted-foreground">{step}</span>
          </li>
        ))}
      </ol>
      <Notice variant="info" title="Manual sending on the web" className="mt-4">
        Messages and calls open in your own apps, so you press Send or Call yourself. SOS starts only when you hold the button on this screen. On a computer, messaging and calling apps may not open, so use your phone for SOS.
      </Notice>
    </div>
  )
}
