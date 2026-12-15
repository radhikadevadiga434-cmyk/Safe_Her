'use client'

import { useState } from 'react'
import { Lock } from 'lucide-react'
import { actionButton } from '@/components/safeher/action-button'
import { PasswordField } from '@/components/safeher/form-field'
import { Notice } from '@/components/safeher/notice'
import { ScreenHeader } from '@/components/safeher/screen-header'
import { SectionCard } from '@/components/safeher/section-card'
import { StatusPill } from '@/components/safeher/status-pill'
import { SwitchRow } from '@/components/safeher/switch-row'
import { useApp } from '@/lib/app-store'
import { useLocation } from '@/lib/location-store'
import { hasErrors, validateConfirm, validatePassword, type FieldErrors } from '@/lib/validation'
import { cn } from '@/lib/utils'

type PwField = 'current' | 'next' | 'confirm'

function ChangePasswordForm() {
  const [values, setValues] = useState({ current: '', next: '', confirm: '' })
  const [errors, setErrors] = useState<FieldErrors<PwField>>({})
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const { changePassword } = useApp()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitError(null)
    setSaved(false)
    const result: FieldErrors<PwField> = {
      current: values.current ? undefined : 'Current password is required.',
      next:
        validatePassword(values.next) ??
        (values.next && values.next === values.current ? 'New password must be different from the current one.' : undefined),
      confirm: validateConfirm(values.next, values.confirm),
    }
    setErrors(result)
    if (hasErrors(result)) return
    setSaving(true)
    try {
      await changePassword(values.current, values.next)
      setValues({ current: '', next: '', confirm: '' })
      setSaved(true)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not update your password. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const set = (k: PwField) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues({ ...values, [k]: e.target.value })
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <PasswordField label="Current password" autoComplete="current-password" value={values.current} onChange={set('current')} error={errors.current} icon={<Lock />} />
      <PasswordField label="New password" autoComplete="new-password" value={values.next} onChange={set('next')} error={errors.next} hint="At least 8 characters with a letter and a number." icon={<Lock />} />
      <PasswordField label="Confirm new password" autoComplete="new-password" value={values.confirm} onChange={set('confirm')} error={errors.confirm} icon={<Lock />} />
      <button type="submit" disabled={saving} aria-busy={saving} className={actionButton('primary', { className: 'disabled:opacity-60' })}>
        {saving ? 'Updating…' : 'Update password'}
      </button>
      {submitError ? <Notice variant="warning" title="Password not changed" live>{submitError}</Notice> : null}
      {saved ? <Notice variant="success" title="Password updated" live>Your password was changed securely.</Notice> : null}
    </form>
  )
}

export default function SettingsScreen() {
  const { mode, settings, updateSettings } = useApp()
  const { status: locationStatus, requestOnce } = useLocation()
  const [settingsError, setSettingsError] = useState<string | null>(null)

  async function saveSettings(patch: Parameters<typeof updateSettings>[0]) {
    try {
      await updateSettings(patch)
      setSettingsError(null)
    } catch (error) {
      setSettingsError(error instanceof Error ? error.message : 'Could not save settings. Please try again.')
    }
  }
  const [notifState, setNotifState] = useState<NotificationPermission | 'unsupported' | null>(() =>
    typeof window === 'undefined' ? null : 'Notification' in window ? Notification.permission : 'unsupported',
  )

  return (
    <div>
      <ScreenHeader title="Settings" backHref="/profile" />
      {settingsError ? (
        <Notice variant="warning" title="Settings not saved" className="mb-4" live>
          {settingsError}
        </Notice>
      ) : null}

      <SectionCard title="SOS">
        <SwitchRow
          label="Include location in SOS"
          description="Adds a map link to messages you send"
          checked={settings.includeLocationInSos}
          onChange={(v) => void saveSettings({ includeLocationInSos: v })}
        />
        <SwitchRow
          label="Confirm before calling"
          description="Ask before opening the dialer"
          checked={settings.confirmBeforeCalling}
          onChange={(v) => void saveSettings({ confirmBeforeCalling: v })}
        />
        <fieldset className="py-3">
          <legend className="font-medium">Cancel countdown</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {([5, 10] as const).map((s) => (
              <label
                key={s}
                className={cn(
                  'flex h-12 cursor-pointer items-center justify-center rounded-xl border font-semibold transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50',
                  settings.sosCountdownSeconds === s ? 'border-ring bg-primary/20' : 'border-border hover:bg-secondary',
                )}
              >
                <input
                  type="radio"
                  name="countdown"
                  value={s}
                  checked={settings.sosCountdownSeconds === s}
                  onChange={() => void saveSettings({ sosCountdownSeconds: s })}
                  className="sr-only"
                />
                {s} seconds
              </label>
            ))}
          </div>
        </fieldset>
      </SectionCard>

      <SectionCard title="Permissions" className="mt-4">
        <div className="flex items-center justify-between gap-3 py-2">
          <div>
            <p className="font-medium">Location</p>
            <StatusPill tone={locationStatus === 'granted' ? 'success' : locationStatus === 'denied' ? 'danger' : 'neutral'} className="mt-1">
              {locationStatus === 'granted' ? 'Allowed' : locationStatus === 'denied' ? 'Blocked' : 'Not checked'}
            </StatusPill>
          </div>
          {locationStatus !== 'granted' ? (
            <button type="button" onClick={() => void requestOnce()} className={actionButton('secondary', { size: 'sm', full: false })}>
              Check
            </button>
          ) : null}
        </div>
        <div className="flex items-center justify-between gap-3 py-2">
          <div>
            <p className="font-medium">Notifications</p>
            <StatusPill tone={notifState === 'granted' ? 'success' : notifState === 'denied' ? 'danger' : 'neutral'} className="mt-1">
              {notifState === 'granted' ? 'Allowed' : notifState === 'denied' ? 'Blocked' : notifState === 'unsupported' ? 'Unsupported' : 'Not asked'}
            </StatusPill>
          </div>
          {notifState === 'default' ? (
            <button
              type="button"
              onClick={async () => setNotifState(await Notification.requestPermission())}
              className={actionButton('secondary', { size: 'sm', full: false })}
            >
              Allow
            </button>
          ) : null}
        </div>
        <Notice variant="backend" title="Automatic SMS needs provider setup" className="mt-2">
          SOS alerts are sent through a text message service. The server must have Twilio or Vonage credentials configured before automatic delivery works.
        </Notice>
      </SectionCard>

      <SectionCard title="Change password" className="mt-4">
        <ChangePasswordForm />
      </SectionCard>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        {mode === 'firebase' ? 'Settings sync to your SafeHer account.' : 'Preview settings are temporary and reset when you reload.'}
      </p>
    </div>
  )
}
