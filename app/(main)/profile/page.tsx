'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BookOpen, LogOut, Mail, Phone, Settings, ShieldCheck, User, Users } from 'lucide-react'
import { actionButton } from '@/components/safeher/action-button'
import { ConfirmDialog } from '@/components/safeher/confirm-dialog'
import { TextField } from '@/components/safeher/form-field'
import { Notice } from '@/components/safeher/notice'
import { ScreenHeader } from '@/components/safeher/screen-header'
import { LinkRow, SectionCard } from '@/components/safeher/section-card'
import { useApp } from '@/lib/app-store'
import { hasErrors, normalizePhone, validateName, validatePhone, type FieldErrors } from '@/lib/validation'

type Field = 'name' | 'phone'

export default function ProfileScreen() {
  const router = useRouter()
  const { user, contacts, updateProfile, signOut } = useApp()
  const [editing, setEditing] = useState(false)
  const [values, setValues] = useState({ name: user?.name ?? '', phone: user?.phone ?? '' })
  const [errors, setErrors] = useState<FieldErrors<Field>>({})
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)

  if (!user) return null

  function startEdit() {
    setValues({ name: user!.name, phone: user!.phone })
    setErrors({})
    setSaved(false)
    setEditing(true)
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const result: FieldErrors<Field> = {
      name: validateName(values.name, 'Full name'),
      phone: validatePhone(values.phone),
    }
    setErrors(result)
    if (hasErrors(result)) {
      e.currentTarget.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
      return
    }
    try {
      await updateProfile({ name: values.name.trim(), phone: normalizePhone(values.phone) })
      setEditing(false)
      setSaveError(null)
      setSaved(true)
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save your profile. Please try again.')
    }
  }

  return (
    <div>
      <ScreenHeader title="Profile" backHref="/home" />

      <div className="flex flex-col items-center text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-primary to-sos text-2xl font-bold text-primary-foreground" aria-hidden="true">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <p className="mt-3 text-xl font-bold">{user.name}</p>
        <p className="text-sm text-muted-foreground">{user.email}</p>
      </div>

      {saved ? (
        <Notice variant="success" title="Profile saved" className="mt-4" live>
          Your updated name and phone number are saved to your SafeHer account.
        </Notice>
      ) : null}
      {saveError ? (
        <Notice variant="warning" title="Profile not saved" className="mt-4" live>
          {saveError}
        </Notice>
      ) : null}
      {logoutError ? (
        <Notice variant="warning" title="Could not log out" className="mt-4" live>
          {logoutError}
        </Notice>
      ) : null}

      <SectionCard title="Personal details" className="mt-5">
        {editing ? (
          <form onSubmit={save} noValidate className="flex flex-col gap-4">
            <TextField label="Full name" required autoComplete="name" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} error={errors.name} icon={<User />} />
            <TextField label="Account email" type="email" autoComplete="email" value={user.email} readOnly hint="Email changes require a separate verification flow." icon={<Mail />} />
            <TextField label="Phone number" required type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={values.phone} onChange={(e) => setValues({ ...values, phone: e.target.value })} error={errors.phone} icon={<Phone />} />
            <div className="flex gap-3">
              <button type="button" onClick={() => setEditing(false)} className={actionButton('secondary')}>
                Cancel
              </button>
              <button type="submit" className={actionButton('primary')}>
                Save
              </button>
            </div>
          </form>
        ) : (
          <>
            <dl className="flex flex-col gap-3 text-sm">
              {[
                ['Name', user.name],
                ['Email', user.email],
                ['Phone', user.phone || 'Not added'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="truncate font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={startEdit} className={actionButton('secondary', { size: 'sm', className: 'mt-4' })}>
              Edit details
            </button>
          </>
        )}
      </SectionCard>

      <SectionCard className="mt-4">
        <LinkRow href="/contacts" icon={<Users />} label="Emergency contacts" description={`${contacts.length} added`} />
        <LinkRow href="/settings" icon={<Settings />} label="Settings" description="SOS, permissions, password" />
        <LinkRow href="/tips" icon={<BookOpen />} label="Safety tips" description="Guides and helplines" />
        <LinkRow href="/status" icon={<ShieldCheck />} label="Feature status" description="Which features are ready and which are in progress" />
      </SectionCard>

      <button type="button" onClick={() => setConfirmLogout(true)} className={actionButton('outline', { className: 'mt-5 border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive' })}>
        <LogOut aria-hidden="true" /> Log out
      </button>

      <ConfirmDialog
        open={confirmLogout}
        title="Log out of SafeHer?"
        description="Your contacts and settings stay saved to your account."
        confirmLabel="Log out"
        destructive
        onCancel={() => setConfirmLogout(false)}
        onConfirm={async () => {
          try {
            await signOut()
            setConfirmLogout(false)
            setLogoutError(null)
            router.replace('/login')
          } catch (error) {
            setLogoutError(error instanceof Error ? error.message : 'Please try logging out again.')
            setConfirmLogout(false)
          }
        }}
      />
    </div>
  )
}
